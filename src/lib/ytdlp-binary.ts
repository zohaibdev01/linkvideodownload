import fs from "fs";
import path from "path";

const localAppData = process.env.LOCALAPPDATA;

function findFastPythonYtDlp(): string | null {
  if (!localAppData) return null;
  const pyRoot = path.join(localAppData, "Programs", "Python");
  if (!fs.existsSync(pyRoot)) return null;
  try {
    const dirs = fs.readdirSync(pyRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name.toLowerCase().startsWith("python"))
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const dir of dirs) {
      const candidate = path.join(pyRoot, dir, "Scripts", "yt-dlp.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {}
  return null;
}

const CANDIDATE_PATHS = [
  process.env.YTDLP_PATH,
  findFastPythonYtDlp(),
  "/usr/local/bin/yt-dlp",
  "/usr/bin/yt-dlp",
  localAppData ? path.join(localAppData, "Microsoft", "WinGet", "Links", "yt-dlp.exe") : null,
  "C:\\ProgramData\\chocolatey\\bin\\yt-dlp.exe",
  "C:\\yt-dlp\\yt-dlp.exe",
].filter((value): value is string => Boolean(value && value.trim()));

export function resolveYtDlpBinary(): string {
  for (const candidate of CANDIDATE_PATHS) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}