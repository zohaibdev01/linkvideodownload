$ErrorActionPreference = "Stop"

$projectRoot = (Get-Location).Path
$backupSuffix = Get-Date -Format "yyyyMMdd-HHmmss"
if (-not (Test-Path (Join-Path $projectRoot "package.json"))) {
  throw "Run this script from your StreamVault project root (the folder containing package.json)."
}

$files = @{
  "src/lib/ytdlp-options.ts" = @'
export const ALLOWED_BROWSERS = new Set(["chrome", "edge", "firefox", "brave"]);

export const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const YTDLP_FETCH_TIMEOUT_MS = Number(
  process.env.YTDLP_FETCH_TIMEOUT_MS || 45_000
);

export const YTDLP_DOWNLOAD_TIMEOUT_MS = Number(
  process.env.YTDLP_DOWNLOAD_TIMEOUT_MS || 10 * 60_000
);

export const MAX_CONCURRENT_YTDLP = Math.max(
  1,
  Number(process.env.MAX_CONCURRENT_YTDLP || 3)
);

let activeYtDlpJobs = 0;

export function acquireYtDlpSlot(): boolean {
  if (activeYtDlpJobs >= MAX_CONCURRENT_YTDLP) return false;
  activeYtDlpJobs += 1;
  return true;
}

export function releaseYtDlpSlot(): void {
  activeYtDlpJobs = Math.max(0, activeYtDlpJobs - 1);
}

export function sanitizeBrowserCookieSource(raw: unknown): string | null {
  if (process.env.ALLOW_BROWSER_COOKIES !== "true") return null;
  if (typeof raw !== "string") return null;

  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === "none") return null;

  return ALLOWED_BROWSERS.has(cleaned) ? cleaned : null;
}

/**
 * Shared yt-dlp flags only. The caller MUST append "--" and targetUrl
 * exactly once, at the end of its argument array.
 */
export function buildCommonYtDlpArgs(
  targetUrl: string,
  browserCookie?: string | null
): string[] {
  const parsed = new URL(targetUrl);

  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    !parsed.hostname
  ) {
    throw new Error("Only valid HTTP and HTTPS media URLs are allowed.");
  }

  const args = [
    "--no-playlist",
    "--no-write-subs",
    "--no-write-thumbnail",
    "--no-mtime",
    "--no-cache-dir",
    "--no-warnings",
    "--socket-timeout",
    "20",
    "--retries",
    "2",
    "--fragment-retries",
    "2",
    "--extractor-retries",
    "2",
    "--user-agent",
    DEFAULT_USER_AGENT,
    "--referer",
    `${parsed.origin}/`,
  ];

  if (browserCookie && ALLOWED_BROWSERS.has(browserCookie)) {
    args.push("--cookies-from-browser", browserCookie);
  }

  return args;
}

/**
 * Accept only simple yt-dlp format IDs or the app's explicit audio/quality
 * tokens. Never pass arbitrary user-supplied selector expressions to yt-dlp.
 */
export function resolveDownloadFormatSelector(
  rawFormat: string | null
): { selector: string; isAudio: boolean } {
  const value = (rawFormat || "best").trim();

  if (
    value === "audio-best" ||
    value === "bestaudio" ||
    value.startsWith("bestaudio/")
  ) {
    return { selector: "bestaudio/best", isAudio: true };
  }

  const heightMatch = value.match(/^height<=([1-9]\d{2,3})$/i);
  if (heightMatch) {
    const height = Number(heightMatch[1]);
    if (height < 144 || height > 4320) {
      throw new Error("Unsupported video height selection.");
    }

    return {
      selector: `bestvideo[height<=${height}]+bestaudio/best[height<=${height}]/best`,
      isAudio: false,
    };
  }

  if (value === "best") {
    return { selector: "bestvideo+bestaudio/best", isAudio: false };
  }

  // yt-dlp format IDs are normally numeric, but some extractors use
  // identifiers containing letters, dots, underscores or hyphens.
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(value)) {
    throw new Error("Invalid format ID. Fetch the media information again.");
  }

  return {
    // First try the chosen video format plus best audio. If the selected
    // format already contains audio or cannot be merged, try it by itself.
    selector: `${value}+bestaudio/${value}/best`,
    isAudio: false,
  };
}
'@

  "src/lib/ytdlp-helpers.ts" = @'
import { z } from "zod";

const ALLOWED_DOMAIN_SUFFIXES = [
  "youtube.com",
  "youtu.be",
  "tiktok.com",
  "instagram.com",
  "facebook.com",
  "fb.watch",
  "fb.com",
  "snapchat.com",
  "twitch.tv",
  "linkedin.com",
];

function isAllowedPlatformHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  return ALLOWED_DOMAIN_SUFFIXES.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );
}

const UrlSchema = z
  .string()
  .trim()
  .min(1, "Please enter a video link.")
  .max(2048, "URL is too long.")
  .refine((value) => {
    try {
      const parsed = new URL(value);

      if (
        (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
        parsed.username ||
        parsed.password ||
        !parsed.hostname
      ) {
        return false;
      }

      return isAllowedPlatformHost(parsed.hostname);
    } catch {
      return false;
    }
  }, "Only supported public media links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch and LinkedIn are accepted.");

export function validateVideoUrl(rawUrl: unknown): string {
  return UrlSchema.parse(rawUrl);
}

export function sanitizeDownloadFilename(title: string, ext: string): string {
  const safeBase =
    (title || "video")
      .normalize("NFKC")
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
      .replace(/[. ]+$/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 80)
      .replace(/^_+|_+$/g, "") || "video";

  const safeExt =
    (ext || "mp4")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase()
      .slice(0, 8) || "mp4";

  return `${safeBase}.${safeExt}`;
}

export function mapYtDlpError(stderr: string): {
  status: number;
  message: string;
} {
  const lower = (stderr || "").toLowerCase();

  if (
    lower.includes("could not resolve host") ||
    lower.includes("domain name not found") ||
    lower.includes("name or service not known") ||
    lower.includes("failed to resolve")
  ) {
    return {
      status: 502,
      message: "Network/DNS lookup failed. Check your connection and try again.",
    };
  }

  if (
    lower.includes("private video") ||
    lower.includes("video is private") ||
    lower.includes("sign in") ||
    lower.includes("login required") ||
    lower.includes("authentication")
  ) {
    return {
      status: 403,
      message: "This media is private or requires authentication.",
    };
  }

  if (
    lower.includes("drm") ||
    lower.includes("widevine") ||
    lower.includes("protected")
  ) {
    return {
      status: 422,
      message: "DRM-protected media is not supported.",
    };
  }

  if (lower.includes("requested format is not available")) {
    return {
      status: 422,
      message:
        "That quality is unavailable for this media. Fetch the available qualities again and choose another one.",
    };
  }

  if (
    lower.includes("ffmpeg") &&
    (lower.includes("not found") ||
      lower.includes("not installed") ||
      lower.includes("unable to"))
  ) {
    return {
      status: 500,
      message:
        "FFmpeg is required to combine video and audio or convert audio. Install FFmpeg and ensure ffmpeg.exe is on PATH.",
    };
  }

  if (lower.includes("unsupported url")) {
    return {
      status: 400,
      message: "This media link format is not supported.",
    };
  }

  if (
    lower.includes("http error 429") ||
    lower.includes("too many requests")
  ) {
    return {
      status: 429,
      message: "The platform is temporarily rate-limiting requests. Try again later.",
    };
  }

  if (lower.includes("video unavailable") || lower.includes("not available")) {
    return {
      status: 404,
      message: "The media is unavailable, deleted, or region-restricted.",
    };
  }

  return {
    status: 502,
    message:
      "yt-dlp could not retrieve this media. Update yt-dlp and verify that the link is public and supported.",
  };
}
'@

  "src/lib/ytdlp-binary.ts" = @'
import fs from "fs";
import path from "path";

const localAppData = process.env.LOCALAPPDATA;

const CANDIDATE_PATHS = [
  process.env.YTDLP_PATH,
  "/usr/local/bin/yt-dlp",
  "/usr/bin/yt-dlp",
  localAppData
    ? path.join(localAppData, "Microsoft", "WinGet", "Links", "yt-dlp.exe")
    : null,
  "C:\\ProgramData\\chocolatey\\bin\\yt-dlp.exe",
  "C:\\yt-dlp\\yt-dlp.exe",
].filter((value): value is string => Boolean(value && value.trim()));

function findInWinGetPackages(): string | null {
  if (!localAppData) return null;

  const packageRoot = path.join(
    localAppData,
    "Microsoft",
    "WinGet",
    "Packages"
  );

  if (!fs.existsSync(packageRoot)) return null;

  try {
    const entries = fs.readdirSync(packageRoot, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.toLowerCase().includes("yt-dlp")) {
        continue;
      }

      const folder = path.join(packageRoot, entry.name);
      const direct = path.join(folder, "yt-dlp.exe");

      if (fs.existsSync(direct)) return direct;

      // WinGet package versions sometimes place the executable one level down.
      for (const child of fs.readdirSync(folder, { withFileTypes: true })) {
        if (!child.isDirectory()) continue;

        const nested = path.join(folder, child.name, "yt-dlp.exe");
        if (fs.existsSync(nested)) return nested;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveYtDlpBinary(): string {
  for (const candidate of CANDIDATE_PATHS) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }

  const wingetExecutable = findInWinGetPackages();
  if (wingetExecutable) return wingetExecutable;

  // Allows normal PATH resolution when yt-dlp was installed with pip,
  // Scoop, Chocolatey, Winget, or a system package manager.
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}
'@

  "src/app/api/info/route.ts" = @'
import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import {
  validateVideoUrl,
  mapYtDlpError,
} from "@/lib/ytdlp-helpers";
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

type YtDlpInfoResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  code: number | null;
  timedOut: boolean;
  spawnError?: string;
};

function runYtDlpInfo(
  binary: string,
  targetUrl: string,
  browserCookie: string | null,
  signal: AbortSignal
): Promise<YtDlpInfoResult> {
  const args = [
    ...buildCommonYtDlpArgs(targetUrl, browserCookie),
    "--skip-download",
    "--dump-single-json",
    "--no-warnings",
    "--",
    targetUrl,
  ];

  return new Promise((resolve) => {
    const proc = spawn(binary, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;

    const finish = (result: YtDlpInfoResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    };

    const onAbort = () => {
      proc.kill("SIGKILL");
      finish({
        ok: false,
        stdout,
        stderr,
        code: null,
        timedOut: false,
        spawnError: "Request cancelled.",
      });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill("SIGKILL");
    }, YTDLP_FETCH_TIMEOUT_MS);

    if (signal.aborted) {
      onAbort();
      return;
    }

    signal.addEventListener("abort", onAbort, { once: true });

    proc.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length + chunk.length > MAX_INFO_OUTPUT) {
        proc.kill("SIGKILL");
        stderr += "\nMetadata output exceeded the permitted size.";
        return;
      }
      stdout += chunk.toString("utf8");
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 65_536) {
        stderr += chunk.toString("utf8").slice(0, 65_536 - stderr.length);
      }
    });

    proc.on("error", (error) => {
      finish({
        ok: false,
        stdout: "",
        stderr,
        code: null,
        timedOut,
        spawnError: error.message,
      });
    });

    proc.on("close", (code) => {
      finish({
        ok: code === 0 && Boolean(stdout),
        stdout,
        stderr,
        code,
        timedOut,
      });
    });
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`info:${ip}`, 15, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${rate.retryAfterSec}s.` },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let targetUrl: string;
  let browserCookie: string | null = null;

  try {
    const body = await req.json();
    targetUrl = validateVideoUrl(body?.url);
    browserCookie = sanitizeBrowserCookieSource(body?.browser);
  } catch (error: unknown) {
    const message =
      error && typeof error === "object" && "errors" in error
        ? String((error as { errors?: Array<{ message?: string }> }).errors?.[0]?.message || "Invalid URL.")
        : "Invalid request. Check the media URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (!acquireYtDlpSlot()) {
    return NextResponse.json(
      { error: "The server is busy. Please try again shortly." },
      { status: 503 }
    );
  }

  try {
    const result = await runYtDlpInfo(
      resolveYtDlpBinary(),
      targetUrl,
      browserCookie,
      req.signal
    );

    if (result.spawnError) {
      return NextResponse.json(
        { error: result.spawnError },
        { status: result.spawnError === "Request cancelled." ? 499 : 500 }
      );
    }

    if (result.timedOut) {
      return NextResponse.json(
        { error: "Media information lookup timed out. Try again." },
        { status: 504 }
      );
    }

    if (!result.ok || !result.stdout) {
      const mapped = mapYtDlpError(result.stderr);
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }

    let info: any;

    try {
      info = JSON.parse(result.stdout);
    } catch {
      return NextResponse.json(
        { error: "yt-dlp returned invalid metadata. Update yt-dlp and try again." },
        { status: 502 }
      );
    }

    if (info.drm || info.has_drm) {
      return NextResponse.json(
        { error: "DRM-protected content cannot be downloaded." },
        { status: 422 }
      );
    }

    const rawFormats: any[] = Array.isArray(info.formats) ? info.formats : [];

    const usableFormats = rawFormats.filter((format) => {
      if (!format || format.format_id == null) return false;

      const id = String(format.format_id);
      if (!/^[a-zA-Z0-9._-]{1,64}$/.test(id)) return false;

      const size = Number(format.filesize || format.filesize_approx || 0);
      return !size || size <= MAX_FORMAT_SIZE;
    });

    const videoFormats = usableFormats
      .filter((format) => format.vcodec && format.vcodec !== "none")
      .map((format) => ({
        format_id: String(format.format_id),
        ext: String(format.ext || "mp4"),
        resolution:
          format.resolution ||
          (format.height ? `${format.height}p` : "Video"),
        height: typeof format.height === "number" ? format.height : null,
        fps: typeof format.fps === "number" ? format.fps : null,
        filesize: format.filesize || format.filesize_approx || null,
        format_note: String(format.format_note || ""),
        has_audio: Boolean(format.acodec && format.acodec !== "none"),
        has_video: true,
        // Keep the original yt-dlp ID. Do not invent a quality selector here.
      }))
      .sort((a, b) => {
        const heightDifference = (b.height || 0) - (a.height || 0);
        if (heightDifference !== 0) return heightDifference;
        return (b.fps || 0) - (a.fps || 0);
      });

    const audioFormats = usableFormats
      .filter(
        (format) =>
          format.acodec &&
          format.acodec !== "none" &&
          (!format.vcodec || format.vcodec === "none")
      )
      .map((format) => ({
        format_id: String(format.format_id),
        ext: String(format.ext || "m4a"),
        resolution: "Audio only",
        filesize: format.filesize || format.filesize_approx || null,
        format_note: String(format.format_note || ""),
        has_audio: true,
        has_video: false,
      }));

    return NextResponse.json(
      {
        title: String(info.title || "Media"),
        thumbnail:
          typeof info.thumbnail === "string" ? info.thumbnail : null,
        duration:
          typeof info.duration === "number" ? info.duration : null,
        extractor: String(info.extractor_key || info.extractor || "Media"),
        // "formats" remains the video list for compatibility with the
        // existing frontend. Video-only formats are intentionally included.
        formats: videoFormats,
        audioFormats,
        audio_only_available: audioFormats.length > 0,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } finally {
    releaseYtDlpSlot();
  }
}
'@

  "src/app/api/download/route.ts" = @'
import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { createReadStream } from "fs";
import { mkdtemp, readdir, rm, stat } from "fs/promises";
import os from "os";
import path from "path";
import { Readable } from "stream";
import {
  validateVideoUrl,
  mapYtDlpError,
  sanitizeDownloadFilename,
} from "@/lib/ytdlp-helpers";
import { resolveYtDlpBinary } from "@/lib/ytdlp-binary";
import {
  acquireYtDlpSlot,
  buildCommonYtDlpArgs,
  releaseYtDlpSlot,
  sanitizeBrowserCookieSource,
  resolveDownloadFormatSelector,
  YTDLP_DOWNLOAD_TIMEOUT_MS,
} from "@/lib/ytdlp-options";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024;
const AUDIO_EXTENSIONS = new Set(["mp3", "m4a", "opus", "wav", "flac"]);

type ProcessResult = {
  code: number | null;
  stderr: string;
  timedOut: boolean;
  cancelled: boolean;
  spawnError?: string;
};

function runYtDlp(
  binary: string,
  args: string[],
  signal: AbortSignal
): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const child = spawn(binary, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });

    let stderr = "";
    let settled = false;
    let timedOut = false;
    let cancelled = false;

    const finish = (result: ProcessResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    };

    const onAbort = () => {
      cancelled = true;
      child.kill("SIGKILL");
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, YTDLP_DOWNLOAD_TIMEOUT_MS);

    if (signal.aborted) {
      onAbort();
    } else {
      signal.addEventListener("abort", onAbort, { once: true });
    }

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 65_536) {
        stderr += chunk.toString("utf8").slice(0, 65_536 - stderr.length);
      }
    });

    child.on("error", (error) => {
      finish({
        code: null,
        stderr,
        timedOut,
        cancelled,
        spawnError: error.message,
      });
    });

    child.on("close", (code) => {
      finish({ code, stderr, timedOut, cancelled });
    });
  });
}

function contentDisposition(filename: string): string {
  const asciiFallback = filename
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\;]/g, "_");

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`download:${ip}`, 8, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many download requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const params = req.nextUrl.searchParams;
  let targetUrl: string;

  try {
    targetUrl = validateVideoUrl(params.get("url"));
  } catch (error: unknown) {
    const message =
      error && typeof error === "object" && "errors" in error
        ? String((error as { errors?: Array<{ message?: string }> }).errors?.[0]?.message || "Unsupported or invalid media URL.")
        : "Unsupported or invalid media URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  let format;
  try {
    format = resolveDownloadFormatSelector(params.get("format_id"));
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid format selection." },
      { status: 400 }
    );
  }

  const rawExt = (params.get("ext") || (format.isAudio ? "m4a" : "mp4"))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const audioExt = AUDIO_EXTENSIONS.has(rawExt) ? rawExt : "m4a";
  const isAudio = format.isAudio;
  const browserCookie = sanitizeBrowserCookieSource(params.get("browser"));

  if (!acquireYtDlpSlot()) {
    return NextResponse.json(
      { error: "The server is busy with active downloads. Please try again shortly." },
      { status: 503 }
    );
  }

  let tempDirectory: string | null = null;
  let responseStreaming = false;

  try {
    tempDirectory = await mkdtemp(path.join(os.tmpdir(), "streamvault-"));
    const outputTemplate = path.join(tempDirectory, "media.%(ext)s");

    const args = [
      ...buildCommonYtDlpArgs(targetUrl, browserCookie),
      "--no-progress",
      "--no-part",
      "--no-overwrites",
      "--max-filesize",
      `${Math.floor(MAX_DOWNLOAD_BYTES / (1024 * 1024))}M`,
      "--format",
      format.selector,
      "--output",
      outputTemplate,
    ];

    if (isAudio) {
      args.push(
        "--extract-audio",
        "--audio-format",
        audioExt,
        "--audio-quality",
        "0"
      );
    } else {
      // YouTube commonly provides video and audio as separate streams.
      // yt-dlp uses FFmpeg to merge them into a single MP4 file.
      args.push("--merge-output-format", "mp4");
    }

    args.push("--", targetUrl);

    const result = await runYtDlp(resolveYtDlpBinary(), args, req.signal);

    if (result.cancelled || req.signal.aborted) {
      return NextResponse.json({ error: "Download cancelled." }, { status: 499 });
    }

    if (result.timedOut) {
      return NextResponse.json(
        { error: "The download timed out. Try a shorter video or another quality." },
        { status: 504 }
      );
    }

    if (result.spawnError) {
      return NextResponse.json(
        { error: `Could not start yt-dlp: ${result.spawnError}` },
        { status: 500 }
      );
    }

    if (result.code !== 0) {
      const mapped = mapYtDlpError(result.stderr);
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }

    const entries = await readdir(tempDirectory);
    const mediaFiles = entries.filter((entry) =>
      /^media\.[a-z0-9]{1,8}$/i.test(entry)
    );

    if (mediaFiles.length !== 1) {
      return NextResponse.json(
        {
          error:
            "yt-dlp completed but did not produce one downloadable media file. Try another quality.",
        },
        { status: 502 }
      );
    }

    const filePath = path.join(tempDirectory, mediaFiles[0]);
    const fileStats = await stat(filePath);

    if (!fileStats.isFile() || fileStats.size <= 0) {
      return NextResponse.json(
        { error: "The downloaded media file is empty." },
        { status: 502 }
      );
    }

    if (fileStats.size > MAX_DOWNLOAD_BYTES) {
      return NextResponse.json(
        { error: "This file exceeds the 500 MB download limit." },
        { status: 413 }
      );
    }

    const actualExt = path.extname(mediaFiles[0]).slice(1).toLowerCase();
    const title = params.get("title") || "streamvault-media";
    const filename = sanitizeDownloadFilename(
      title,
      isAudio ? audioExt : actualExt || "mp4"
    );

    const contentType = isAudio
      ? audioExt === "mp3"
        ? "audio/mpeg"
        : audioExt === "wav"
          ? "audio/wav"
          : audioExt === "flac"
            ? "audio/flac"
            : audioExt === "opus"
              ? "audio/opus"
              : "audio/mp4"
      : actualExt === "webm"
        ? "video/webm"
        : actualExt === "mkv"
          ? "video/x-matroska"
          : "video/mp4";

    const nodeStream = createReadStream(filePath);
    let streamCleaned = false;
    const cleanupAfterStream = () => {
      if (streamCleaned) return;
      streamCleaned = true;
      if (tempDirectory) void rm(tempDirectory, { recursive: true, force: true });
      releaseYtDlpSlot();
    };
    nodeStream.once("close", cleanupAfterStream);
    nodeStream.once("error", cleanupAfterStream);
    responseStreaming = true;

    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

    // The temporary file is deleted when the response stream closes, including
    // when the browser disconnects before the transfer finishes.
    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileStats.size),
        "Content-Disposition": contentDisposition(filename),
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected download error occurred.",
      },
      { status: 500 }
    );
  } finally {
    // Keep the concurrency slot until the browser finishes receiving the file.
    // For every early-return/error path, clean up immediately here.
    if (!responseStreaming) {
      if (tempDirectory) {
        await rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
      }
      releaseYtDlpSlot();
    }
  }
}
'@
}

foreach ($entry in $files.GetEnumerator()) {
  $fullPath = Join-Path $projectRoot $entry.Key
  $directory = Split-Path -Parent $fullPath

  if (-not (Test-Path $directory)) {
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
  }

  if (Test-Path $fullPath) {
    Copy-Item -LiteralPath $fullPath -Destination "$fullPath.backup.$backupSuffix" -Force
  }

  Set-Content -LiteralPath $fullPath -Value $entry.Value -Encoding utf8
  Write-Host "Updated: $($entry.Key)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Backend files updated. Next checks:" -ForegroundColor Cyan
Write-Host "  1) Confirm FFmpeg is installed: ffmpeg -version"
Write-Host "  2) Confirm yt-dlp is installed: yt-dlp --version"
Write-Host "  3) Run: npm run build"
Write-Host ""
Write-Host "Important: this backend expects the existing frontend to send format_id=audio-best for Audio Only."
Write-Host "The /api/info response keeps formats[] for video and adds audioFormats[]."
