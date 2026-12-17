export const ALLOWED_BROWSERS = new Set(["chrome", "edge", "firefox", "brave"]);

export const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const YTDLP_FETCH_TIMEOUT_MS = Number(
  process.env.YTDLP_FETCH_TIMEOUT_MS || 35_000
);

export const YTDLP_DOWNLOAD_TIMEOUT_MS = Number(
  process.env.YTDLP_DOWNLOAD_TIMEOUT_MS || 10 * 60_000
);

export const MAX_CONCURRENT_YTDLP = Math.max(
  1,
  Number(process.env.MAX_CONCURRENT_YTDLP || 6)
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

const SHORT_LINK_HOSTS = new Set(["vt.tiktok.com", "vm.tiktok.com", "youtu.be", "t.co", "fb.watch"]);

export function buildCommonYtDlpArgs(
  targetUrl: string,
  browserCookie?: string | null
): string[] {
  const parsed = new URL(targetUrl);
  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
    throw new Error("Only valid HTTP and HTTPS media URLs are allowed.");
  }

  const args = [
    "--force-ipv4",
    "--no-playlist",
    "--no-write-subs",
    "--no-write-auto-subs",
    "--no-write-thumbnail",
    "--no-mtime",
    "--no-warnings",
    "--ignore-config",
    "--socket-timeout",
    "10",
    "--retries",
    "1",
    "--fragment-retries",
    "1",
    "--extractor-retries",
    "1",
    "--user-agent",
    DEFAULT_USER_AGENT,
  ];

  // Skip forced Referer on short redirect links (faster resolution on TikTok/X/FB)
  if (!SHORT_LINK_HOSTS.has(parsed.hostname.toLowerCase())) {
    args.push("--referer", `${parsed.origin}/`);
  }

  if (browserCookie && ALLOWED_BROWSERS.has(browserCookie)) {
    args.push("--cookies-from-browser", browserCookie);
  }

  return args;
}

export function resolveDownloadFormatSelector(
  rawFormat: string | null
): { selector: string; isAudio: boolean } {
  const value = (rawFormat || "best").trim();

  if (value === "audio-best" || value === "bestaudio" || value.startsWith("bestaudio/")) {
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

  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(value)) {
    throw new Error("Invalid format ID. Fetch the media information again.");
  }

  return {
    selector: `${value}+bestaudio/${value}/best`,
    isAudio: false,
  };
}