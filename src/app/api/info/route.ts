import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { validateVideoUrl, mapYtDlpError } from "@/lib/ytdlp-helpers";
import { resolveYtDlpBinary } from "@/lib/ytdlp-binary";
import {
  acquireYtDlpSlot,
  buildCommonYtDlpArgs,
  releaseYtDlpSlot,
  sanitizeBrowserCookieSource,
  YTDLP_FETCH_TIMEOUT_MS,
} from "@/lib/ytdlp-options";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isHostInCooldown, markHostCooldown, waitForPoliteSlot } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FORMAT_SIZE = Number(process.env.MAX_DOWNLOAD_MB || 2048) * 1024 * 1024;
const MAX_INFO_OUTPUT = 20 * 1024 * 1024;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1000;
const STANDARD_HEIGHTS = [2160, 1440, 1080, 720, 480, 360, 240] as const;

const HEIGHT_LABELS: Record<number, string> = {
  2160: "2160p (4K)",
  1440: "1440p (2K)",
  1080: "1080p (Full HD)",
  720: "720p (HD)",
  480: "480p",
  360: "360p",
  240: "240p",
};

type InfoPayload = {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  extractor: string;
  formats: Array<{
    format_id: string;
    ext: string;
    resolution: string;
    height: number | null;
    fps: number | null;
    filesize: number | null;
    format_note: string;
    has_audio: boolean;
    has_video: boolean;
  }>;
  audioFormats: Array<{
    format_id: string;
    ext: string;
    resolution: string;
    filesize: number | null;
    format_note: string;
    has_audio: boolean;
    has_video: boolean;
  }>;
  audio_only_available: boolean;
};

const gInfo = globalThis as typeof globalThis & { __lvdInfoCache?: Map<string, { payload: InfoPayload; expiresAt: number }> };
const infoCache = gInfo.__lvdInfoCache ?? (gInfo.__lvdInfoCache = new Map<string, { payload: InfoPayload; expiresAt: number }>());
const inFlightRequests = new Map<
  string,
  Promise<{ ok: true; payload: InfoPayload } | { ok: false; status: number; error: string }>
>();

function getCachedInfo(cacheKey: string): InfoPayload | null {
  const entry = infoCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    infoCache.delete(cacheKey);
    return null;
  }
  return entry.payload;
}

function setCachedInfo(cacheKey: string, payload: InfoPayload) {
  const now = Date.now();
  if (infoCache.size >= MAX_CACHE_ENTRIES) {
    infoCache.forEach((v, k) => {
      if (v.expiresAt <= now) infoCache.delete(k);
    });
    if (infoCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = infoCache.keys().next().value;
      if (oldest) infoCache.delete(oldest);
    }
  }
  infoCache.set(cacheKey, { payload, expiresAt: now + CACHE_TTL_MS });
}

function runYtDlpInfo(binary: string, targetUrl: string, browserCookie: string | null, signal: AbortSignal) {
  const args = [
    ...buildCommonYtDlpArgs(targetUrl, browserCookie),
    "--no-playlist",
    "--no-check-formats",
    "--no-progress",
    "--no-warnings",
    "--no-write-info-json",
    "--no-write-thumbnail",
    "--no-write-description",
    "--socket-timeout",
    "10",
    "--ignore-config",
    "--retries",
    "1",
    "--extractor-retries",
    "1",
    "--skip-download",
    "--dump-single-json",
    "--",
    targetUrl,
  ];

  return new Promise<{ ok: boolean; stdout: string; stderr: string; code: number | null; timedOut: boolean; spawnError?: string }>((resolve) => {
    const proc = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true, env: { ...process.env, PYTHONUNBUFFERED: "1" } });
    const stdoutChunks: Buffer[] = [];
    let stdoutLen = 0;
    let stderr = "";
    let settled = false;
    let timedOut = false;

    const finish = (result: { ok: boolean; stdout: string; stderr: string; code: number | null; timedOut: boolean; spawnError?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    };

    const onAbort = () => {
      proc.kill("SIGKILL");
      finish({ ok: false, stdout: "", stderr, code: null, timedOut: false, spawnError: "Request cancelled." });
    };

    const timer = setTimeout(() => { timedOut = true; proc.kill("SIGKILL"); }, YTDLP_FETCH_TIMEOUT_MS);
    if (signal.aborted) { onAbort(); return; }
    signal.addEventListener("abort", onAbort, { once: true });

    proc.stdout.on("data", (chunk: Buffer) => {
      if (stdoutLen + chunk.length > MAX_INFO_OUTPUT) {
        proc.kill("SIGKILL");
        stderr += "\nMetadata output exceeded the permitted size.";
        return;
      }
      stdoutChunks.push(chunk);
      stdoutLen += chunk.length;
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 65_536) stderr += chunk.toString("utf8").slice(0, 65_536 - stderr.length);
    });

    proc.on("error", (error) => finish({ ok: false, stdout: "", stderr, code: null, timedOut, spawnError: error.message }));
    proc.on("close", (code) => {
      const stdout = stdoutLen > 0 ? Buffer.concat(stdoutChunks).toString("utf8") : "";
      finish({ ok: code === 0 && Boolean(stdout), stdout, stderr, code, timedOut });
    });
  });
}

function buildInfoPayload(info: any): InfoPayload {
  const rawFormats: any[] = Array.isArray(info.formats) ? info.formats : [];
  const usableFormats = rawFormats.filter((format) => {
    if (!format || format.format_id == null) return false;
    if (!/^[a-zA-Z0-9._-]{1,64}$/.test(String(format.format_id))) return false;
    const size = Number(format.filesize || format.filesize_approx || 0);
    return !size || size <= MAX_FORMAT_SIZE;
  });

  const videoCandidates = usableFormats.filter(
    (f) => f.vcodec && f.vcodec !== "none" && typeof f.height === "number" && f.height > 0,
  );
  const rawAudioCandidates = usableFormats.filter(
    (f) => f.acodec && f.acodec !== "none" && (!f.vcodec || f.vcodec === "none"),
  );

  const bestAudio = rawAudioCandidates
    .slice()
    .sort((a, b) => Number(b.abr || b.tbr || 0) - Number(a.abr || a.tbr || 0))[0];
  const audioSizeEstimate = Number(bestAudio?.filesize || bestAudio?.filesize_approx || 0);

  const availableHeights = new Set<number>(
    videoCandidates.map((f) => Number(f.height)).filter((h) => Number.isFinite(h)),
  );

  const cleanVideoFormats: InfoPayload["formats"] = [];

  for (const targetHeight of STANDARD_HEIGHTS) {
    const matching = videoCandidates.filter((f) => {
      const h = Number(f.height);
      return h === targetHeight || (h >= targetHeight - 20 && h <= targetHeight + 20);
    });
    if (matching.length === 0) continue;

    matching.sort((a, b) => {
      const aMp4 = String(a.ext).toLowerCase() === "mp4" ? 1 : 0;
      const bMp4 = String(b.ext).toLowerCase() === "mp4" ? 1 : 0;
      if (bMp4 !== aMp4) return bMp4 - aMp4;
      const aAudio = a.acodec && a.acodec !== "none" ? 1 : 0;
      const bAudio = b.acodec && b.acodec !== "none" ? 1 : 0;
      if (bAudio !== aAudio) return bAudio - aAudio;
      return Number(b.fps || 0) - Number(a.fps || 0);
    });

    const pick = matching[0];
    const videoSize = Number(pick.filesize || pick.filesize_approx || 0);
    const hasEmbeddedAudio = Boolean(pick.acodec && pick.acodec !== "none");
    const totalSize = videoSize > 0
      ? videoSize + (hasEmbeddedAudio ? 0 : audioSizeEstimate)
      : null;

    cleanVideoFormats.push({
      format_id: `h${targetHeight}`,
      ext: "mp4",
      resolution: HEIGHT_LABELS[targetHeight] || `${targetHeight}p`,
      height: targetHeight,
      fps: typeof pick.fps === "number" ? Math.round(pick.fps) : null,
      filesize: totalSize && totalSize <= MAX_FORMAT_SIZE ? totalSize : null,
      format_note: targetHeight >= 1080 ? "MP4 • Audio + Video" : "MP4",
      has_audio: true,
      has_video: true,
    });
  }

  if (cleanVideoFormats.length === 0 && availableHeights.size > 0) {
    cleanVideoFormats.push({
      format_id: "best",
      ext: "mp4",
      resolution: "Best Quality (HD)",
      height: Math.max(...Array.from(availableHeights)),
      fps: null,
      filesize: null,
      format_note: "MP4 • Audio + Video",
      has_audio: true,
      has_video: true,
    });
  }

  const audioFormats: InfoPayload["audioFormats"] =
    rawAudioCandidates.length > 0 || videoCandidates.length > 0
      ? [
          {
            format_id: "audio-mp3",
            ext: "mp3",
            resolution: "Audio Only (MP3)",
            filesize: audioSizeEstimate > 0 ? audioSizeEstimate : null,
            format_note: "Best Quality",
            has_audio: true,
            has_video: false,
          },
          {
            format_id: "audio-m4a",
            ext: "m4a",
            resolution: "Audio Only (M4A)",
            filesize: audioSizeEstimate > 0 ? audioSizeEstimate : null,
            format_note: "Original Audio",
            has_audio: true,
            has_video: false,
          },
        ]
      : [];

  return {
    title: String(info.title || "Media"),
    thumbnail: typeof info.thumbnail === "string" ? info.thumbnail : null,
    duration: typeof info.duration === "number" ? info.duration : null,
    extractor: String(info.extractor_key || info.extractor || "Media"),
    formats: cleanVideoFormats,
    audioFormats,
    audio_only_available: audioFormats.length > 0,
  };
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`info:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: `Too many requests. Retry in ${rate.retryAfterSec}s.` }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } });
  }

  let targetUrl: string;
  let browserCookie: string | null = null;
  try {
    const body = await req.json();
    targetUrl = validateVideoUrl(body?.url);
    browserCookie = sanitizeBrowserCookieSource(body?.browser);
  } catch (error: unknown) {
    const message = error && typeof error === "object" && "errors" in error
      ? String((error as { errors?: Array<{ message?: string }> }).errors?.[0]?.message || "Invalid URL.")
      : "Invalid request. Check the media URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const cacheKey = `${targetUrl}|${browserCookie || ""}`;
  const cached = getCachedInfo(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "Cache-Control": "no-store, max-age=0", "X-Cache": "HIT", "X-Content-Type-Options": "nosniff" } });
  }

  const existingInFlight = inFlightRequests.get(cacheKey);
  if (existingInFlight) {
    const shared = await existingInFlight;
    if (!shared.ok) return NextResponse.json({ error: shared.error }, { status: shared.status });
    return NextResponse.json(shared.payload, { headers: { "Cache-Control": "no-store, max-age=0", "X-Cache": "COALESCED", "X-Content-Type-Options": "nosniff" } });
  }

  const cd = isHostInCooldown(targetUrl);
  if (cd.cooling) {
    return NextResponse.json({ error: `This platform is temporarily rate-limited. Retry in ${cd.retryAfterSec}s.` }, { status: 429, headers: { "Retry-After": String(cd.retryAfterSec) } });
  }
  if (!acquireYtDlpSlot()) {
    return NextResponse.json({ error: "The server is busy. Please try again shortly." }, { status: 503 });
  }

  const fetchPromise = (async (): Promise<{ ok: true; payload: InfoPayload } | { ok: false; status: number; error: string }> => {
    try {
      await waitForPoliteSlot();
      const result = await runYtDlpInfo(resolveYtDlpBinary(), targetUrl, browserCookie, req.signal);
      if (result.spawnError) return { ok: false, status: result.spawnError === "Request cancelled." ? 499 : 500, error: result.spawnError };
      if (result.timedOut) return { ok: false, status: 504, error: "Media information lookup timed out. Try again." };
      if (!result.ok || !result.stdout) {
        const mapped = mapYtDlpError(result.stderr);
        if (mapped.status === 429) markHostCooldown(targetUrl);
        return { ok: false, status: mapped.status, error: mapped.message };
      }
      let info: any;
      try { info = JSON.parse(result.stdout); } catch { return { ok: false, status: 502, error: "yt-dlp returned invalid metadata. Update yt-dlp and try again." }; }
      if (info.drm || info.has_drm) return { ok: false, status: 422, error: "DRM-protected content cannot be downloaded." };
      const payload = buildInfoPayload(info);
      setCachedInfo(cacheKey, payload);
      return { ok: true, payload };
    } finally {
      releaseYtDlpSlot();
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, fetchPromise);
  const outcome = await fetchPromise;
  if (!outcome.ok) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  return NextResponse.json(outcome.payload, { headers: { "Cache-Control": "no-store, max-age=0", "X-Cache": "MISS", "X-Content-Type-Options": "nosniff" } });
}