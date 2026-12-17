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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FORMAT_SIZE = 500 * 1024 * 1024;
const MAX_INFO_OUTPUT = 20 * 1024 * 1024;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;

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

const infoCache = new Map<string, { payload: InfoPayload; expiresAt: number }>();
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
    for (const [k, v] of infoCache.entries()) {
      if (v.expiresAt <= now) infoCache.delete(k);
    }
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

  const videoFormats = usableFormats
    .filter((f) => f.vcodec && f.vcodec !== "none")
    .map((f) => ({
      format_id: String(f.format_id),
      ext: String(f.ext || "mp4"),
      resolution: f.resolution || (f.height ? `${f.height}p` : "Video"),
      height: typeof f.height === "number" ? f.height : null,
      fps: typeof f.fps === "number" ? f.fps : null,
      filesize: f.filesize || f.filesize_approx || null,
      format_note: String(f.format_note || ""),
      has_audio: Boolean(f.acodec && f.acodec !== "none"),
      has_video: true,
    }))
    .sort((a, b) => (b.height || 0) - (a.height || 0) || (b.fps || 0) - (a.fps || 0));

  const audioFormats = usableFormats
    .filter((f) => f.acodec && f.acodec !== "none" && (!f.vcodec || f.vcodec === "none"))
    .map((f) => ({
      format_id: String(f.format_id),
      ext: String(f.ext || "m4a"),
      resolution: "Audio only",
      filesize: f.filesize || f.filesize_approx || null,
      format_note: String(f.format_note || ""),
      has_audio: true,
      has_video: false,
    }));

  return {
    title: String(info.title || "Media"),
    thumbnail: typeof info.thumbnail === "string" ? info.thumbnail : null,
    duration: typeof info.duration === "number" ? info.duration : null,
    extractor: String(info.extractor_key || info.extractor || "Media"),
    formats: videoFormats,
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

  if (!acquireYtDlpSlot()) {
    return NextResponse.json({ error: "The server is busy. Please try again shortly." }, { status: 503 });
  }

  const fetchPromise = (async (): Promise<{ ok: true; payload: InfoPayload } | { ok: false; status: number; error: string }> => {
    try {
      const result = await runYtDlpInfo(resolveYtDlpBinary(), targetUrl, browserCookie, req.signal);
      if (result.spawnError) return { ok: false, status: result.spawnError === "Request cancelled." ? 499 : 500, error: result.spawnError };
      if (result.timedOut) return { ok: false, status: 504, error: "Media information lookup timed out. Try again." };
      if (!result.ok || !result.stdout) {
        const mapped = mapYtDlpError(result.stderr);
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