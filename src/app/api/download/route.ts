import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { createReadStream } from "fs";
import { mkdtemp, readdir, rm, stat } from "fs/promises";
import os from "os";
import path from "path";
import { Readable } from "stream";
import { validateVideoUrl, mapYtDlpError, sanitizeDownloadFilename } from "@/lib/ytdlp-helpers";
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
import { isHostInCooldown, markHostCooldown, waitForPoliteSlot } from "@/lib/request-guard";
import {
  failJobProgress,
  finishJobProgress,
  initJobProgress,
  parseYtDlpProgressLine,
  sanitizeJobId,
  setJobStage,
} from "@/lib/download-progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOWNLOAD_MB = Math.max(50, Number(process.env.MAX_DOWNLOAD_MB || 2048));
const MAX_DOWNLOAD_BYTES = MAX_DOWNLOAD_MB * 1024 * 1024;
const AUDIO_EXTENSIONS = new Set(["mp3", "m4a", "opus", "wav", "flac"]);

function resolvePresetFormat(rawFormatId: string | null): { selector: string; isAudio: boolean; forcedExt?: string } | null {
  const id = (rawFormatId || "").trim().toLowerCase();
  // Prefer H.264 (avc) video + AAC (mp4a) audio so downloaded MP4s play on Windows, iOS, Android & WhatsApp
  if (!id || id === "best") {
    return {
      selector:
        "bv*[vcodec^=avc][ext=mp4]+ba[acodec^=mp4a]/bv*[vcodec^=avc]+ba[acodec^=mp4a]/b[vcodec^=avc][ext=mp4]/bv*[ext=mp4]+ba[ext=m4a]/bv*+ba/b[ext=mp4]/b",
      isAudio: false,
    };
  }
  const heightMatch = id.match(/^h(2160|1440|1080|720|480|360|240)$/);
  if (heightMatch) {
    const h = heightMatch[1];
    return {
      selector:
        `bv*[height<=${h}][vcodec^=avc][ext=mp4]+ba[acodec^=mp4a]/` +
        `bv*[height<=${h}][vcodec^=avc]+ba[acodec^=mp4a]/` +
        `b[height<=${h}][vcodec^=avc][ext=mp4]/` +
        `bv*[height<=${h}][ext=mp4]+ba[ext=m4a]/` +
        `bv*[height<=${h}]+ba/b[height<=${h}][ext=mp4]/b[height<=${h}]/b`,
      isAudio: false,
    };
  }
  if (id === "audio-mp3") {
    return { selector: "ba[acodec^=mp4a]/ba[ext=m4a]/ba/bestaudio/b", isAudio: true, forcedExt: "mp3" };
  }
  if (id === "audio-m4a") {
    return { selector: "ba[acodec^=mp4a]/ba[ext=m4a]/ba/bestaudio/b", isAudio: true, forcedExt: "m4a" };
  }
  return null;
}

function runYtDlp(binary: string, args: string[], signal: AbortSignal, jobId: string | null) {
  return new Promise<{ code: number | null; stderr: string; timedOut: boolean; cancelled: boolean; spawnError?: string }>((resolve) => {
    const child = spawn(binary, args, {
      stdio: ["ignore", jobId ? "pipe" : "ignore", "pipe"],
      windowsHide: true,
      env: { ...process.env, PYTHONUNBUFFERED: "1" },
    });
    let stderr = "";
    let stdoutRemainder = "";
    let stderrRemainder = "";
    let settled = false;
    let timedOut = false;
    let cancelled = false;

    const finish = (result: { code: number | null; stderr: string; timedOut: boolean; cancelled: boolean; spawnError?: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    };

    const onAbort = () => { cancelled = true; child.kill("SIGKILL"); };
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, YTDLP_DOWNLOAD_TIMEOUT_MS);
    if (signal.aborted) onAbort(); else signal.addEventListener("abort", onAbort, { once: true });

    if (jobId && child.stdout) {
      child.stdout.on("data", (chunk: Buffer) => {
        stdoutRemainder += chunk.toString("utf8");
        const lines = stdoutRemainder.split(/\r?\n|\r/);
        stdoutRemainder = lines.pop() ?? "";
        for (const line of lines) parseYtDlpProgressLine(jobId, line);
      });
    }

    child.stderr?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      if (stderr.length < 65_536) stderr += text.slice(0, 65_536 - stderr.length);
      if (jobId) {
        stderrRemainder += text;
        const lines = stderrRemainder.split(/\r?\n|\r/);
        stderrRemainder = lines.pop() ?? "";
        for (const line of lines) parseYtDlpProgressLine(jobId, line);
      }
    });

    child.on("error", (error) => finish({ code: null, stderr, timedOut, cancelled, spawnError: error.message }));
    child.on("close", (code) => {
      if (jobId && stdoutRemainder) parseYtDlpProgressLine(jobId, stdoutRemainder);
      if (jobId && stderrRemainder) parseYtDlpProgressLine(jobId, stderrRemainder);
      finish({ code, stderr, timedOut, cancelled });
    });
  });
}

function contentDisposition(filename: string): string {
  const asciiFallback = filename.normalize("NFKD").replace(/[^\x20-\x7E]/g, "_").replace(/["\\;]/g, "_");
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`download:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many download requests. Please wait a moment." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } });
  }

  const params = req.nextUrl.searchParams;
  const jobId = sanitizeJobId(params.get("job"));
  let targetUrl: string;
  try {
    targetUrl = validateVideoUrl(params.get("url"));
  } catch (error: unknown) {
    const message = error && typeof error === "object" && "errors" in error
      ? String((error as { errors?: Array<{ message?: string }> }).errors?.[0]?.message || "Unsupported or invalid media URL.")
      : "Unsupported or invalid media URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const rawFormatId = params.get("format_id");
  const preset = resolvePresetFormat(rawFormatId);
  let format: { selector: string; isAudio: boolean; forcedExt?: string };
  if (preset) {
    format = preset;
  } else {
    try {
      format = resolveDownloadFormatSelector(rawFormatId);
    } catch (error: unknown) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid format selection." }, { status: 400 });
    }
  }

  const rawExt = (format.forcedExt || params.get("ext") || (format.isAudio ? "m4a" : "mp4")).toLowerCase().replace(/[^a-z0-9]/g, "");
  const audioExt = AUDIO_EXTENSIONS.has(rawExt) ? rawExt : "m4a";
  const isAudio = format.isAudio;
  const browserCookie = sanitizeBrowserCookieSource(params.get("browser"));

  const cd = isHostInCooldown(targetUrl);
  if (cd.cooling) {
    return NextResponse.json({ error: `This platform is temporarily rate-limited. Retry in ${cd.retryAfterSec}s.` }, { status: 429, headers: { "Retry-After": String(cd.retryAfterSec) } });
  }
  if (!acquireYtDlpSlot()) {
    return NextResponse.json({ error: "The server is busy with active downloads. Please try again shortly." }, { status: 503 });
  }
  if (jobId) initJobProgress(jobId);

  let tempDirectory: string | null = null;
  let responseStreaming = false;
  try {
    tempDirectory = await mkdtemp(path.join(os.tmpdir(), "linkvideodownload-"));
    const outputTemplate = path.join(tempDirectory, "media.%(ext)s");
    const args = [
      ...buildCommonYtDlpArgs(targetUrl, browserCookie),
      "--no-part",
      "--no-overwrites",
      "--socket-timeout",
      "20",
      "--retries",
      "3",
      "--fragment-retries",
      "3",
      "--concurrent-fragments",
      "8",
      "--http-chunk-size",
      "10M",
      "--buffer-size",
      "64K",
      "--max-filesize",
      `${MAX_DOWNLOAD_MB}M`,
      "--format",
      format.selector,
      "--output",
      outputTemplate,
    ];

    if (jobId) {
      args.push("--newline", "--progress");
    } else {
      args.push("--no-progress");
    }

    if (isAudio) {
      args.push("--extract-audio", "--audio-format", audioExt, "--audio-quality", "0");
    } else {
      // Sort for maximum universal playback compatibility (H.264 + AAC in MP4)
      args.push(
        "--format-sort",
        "vcodec:h264,res,acodec:aac,ext:mp4:m4a",
        "--merge-output-format",
        "mp4",
        "--postprocessor-args",
        "Merger+ffmpeg:-movflags +faststart"
      );
    }
    args.push("--", targetUrl);

    await waitForPoliteSlot();
    const result = await runYtDlp(resolveYtDlpBinary(), args, req.signal, jobId);
    if (result.cancelled || req.signal.aborted) {
      if (jobId) failJobProgress(jobId, "Download cancelled.");
      return NextResponse.json({ error: "Download cancelled." }, { status: 499 });
    }
    if (result.timedOut) {
      const msg = "The download timed out. Try a shorter video or lower quality.";
      if (jobId) failJobProgress(jobId, msg);
      return NextResponse.json({ error: msg }, { status: 504 });
    }
    if (result.spawnError) {
      const msg = `Could not start yt-dlp: ${result.spawnError}`;
      if (jobId) failJobProgress(jobId, msg);
      return NextResponse.json({ error: msg }, { status: 500 });
    }
    if (result.code !== 0) {
      const mapped = mapYtDlpError(result.stderr);
      if (mapped.status === 429) markHostCooldown(targetUrl);
      if (jobId) failJobProgress(jobId, mapped.message);
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }

    const entries = await readdir(tempDirectory);
    const mediaFiles = entries.filter((e) => /^media\.[a-z0-9]{1,8}$/i.test(e));
    if (mediaFiles.length !== 1) {
      const msg = "yt-dlp completed but did not produce one downloadable media file. Try another quality.";
      if (jobId) failJobProgress(jobId, msg);
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const filePath = path.join(tempDirectory, mediaFiles[0]);
    const fileStats = await stat(filePath);
    if (!fileStats.isFile() || fileStats.size <= 0) {
      const msg = "The downloaded media file is empty.";
      if (jobId) failJobProgress(jobId, msg);
      return NextResponse.json({ error: msg }, { status: 502 });
    }
    if (fileStats.size > MAX_DOWNLOAD_BYTES) {
      const msg = `This file exceeds the ${MAX_DOWNLOAD_MB} MB download limit.`;
      if (jobId) failJobProgress(jobId, msg);
      return NextResponse.json({ error: msg }, { status: 413 });
    }

    const actualExt = path.extname(mediaFiles[0]).slice(1).toLowerCase();
    const title = params.get("title") || "linkvideodownload-media";
    const filename = sanitizeDownloadFilename(title, isAudio ? audioExt : actualExt || "mp4");
    const contentType = isAudio
      ? audioExt === "mp3" ? "audio/mpeg" : audioExt === "wav" ? "audio/wav" : audioExt === "flac" ? "audio/flac" : audioExt === "opus" ? "audio/opus" : "audio/mp4"
      : actualExt === "webm" ? "video/webm" : actualExt === "mkv" ? "video/x-matroska" : "video/mp4";

    if (jobId) {
      setJobStage(jobId, "streaming", "Sending to browser Downloads...", {
        totalBytes: fileStats.size,
        totalMB: Number((fileStats.size / (1024 * 1024)).toFixed(2)),
        percent: 99,
      });
    }

    const nodeStream = createReadStream(filePath);
    let streamCleaned = false;
    const cleanupAfterStream = () => {
      if (streamCleaned) return;
      streamCleaned = true;
      if (jobId) finishJobProgress(jobId, fileStats.size);
      if (tempDirectory) void rm(tempDirectory, { recursive: true, force: true });
      releaseYtDlpSlot();
    };
    nodeStream.once("close", cleanupAfterStream);
    nodeStream.once("error", cleanupAfterStream);
    responseStreaming = true;

    return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileStats.size),
        "Content-Disposition": contentDisposition(filename),
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        "X-Accel-Buffering": "no",
        ...(jobId ? { "X-Download-Job": jobId } : {}),
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "An unexpected download error occurred.";
    if (jobId) failJobProgress(jobId, msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    if (!responseStreaming) {
      if (tempDirectory) await rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
      releaseYtDlpSlot();
    }
  }
}