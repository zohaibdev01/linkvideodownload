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
  "linkedin.com", "x.com", "twitter.com", "mobile.twitter.com",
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
  }, "Only supported public media links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn and X (Twitter) are accepted.");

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
