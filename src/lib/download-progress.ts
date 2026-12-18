export type DownloadStage = "preparing" | "downloading" | "merging" | "streaming" | "done" | "error";

export interface DownloadJobProgress {
  stage: DownloadStage;
  percent: number | null;
  downloadedBytes: number;
  totalBytes: number | null;
  downloadedMB: number;
  totalMB: number | null;
  speedMBps: number;
  eta: string | null;
  statusText: string;
  updatedAt: number;
  done: boolean;
  error?: string;
}

const JOB_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const JOB_TTL_MS = 10 * 60 * 1000;
const MAX_JOBS = 500;
const globalForJobs = globalThis as typeof globalThis & {
  __lvdDownloadJobs?: Map<string, DownloadJobProgress>;
};
const jobs =
  globalForJobs.__lvdDownloadJobs ??
  (globalForJobs.__lvdDownloadJobs = new Map<string, DownloadJobProgress>());

function pruneJobs(now: number) {
  jobs.forEach((job, id) => {
    if (now - job.updatedAt > JOB_TTL_MS) jobs.delete(id);
  });
  while (jobs.size > MAX_JOBS) {
    const oldest = jobs.keys().next().value;
    if (!oldest) break;
    jobs.delete(oldest);
  }
}

export function sanitizeJobId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return JOB_ID_RE.test(trimmed) ? trimmed : null;
}

export function initJobProgress(jobId: string): DownloadJobProgress {
  const now = Date.now();
  pruneJobs(now);
  const entry: DownloadJobProgress = {
    stage: "preparing",
    percent: null,
    downloadedBytes: 0,
    totalBytes: null,
    downloadedMB: 0,
    totalMB: null,
    speedMBps: 0,
    eta: null,
    statusText: "Connecting to media source...",
    updatedAt: now,
    done: false,
  };
  jobs.set(jobId, entry);
  return entry;
}

export function getJobProgress(jobId: string): DownloadJobProgress | null {
  const entry = jobs.get(jobId);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > JOB_TTL_MS) {
    jobs.delete(jobId);
    return null;
  }
  return entry;
}

export function setJobStage(jobId: string, stage: DownloadStage, statusText: string, overrides?: Partial<DownloadJobProgress>) {
  const existing = jobs.get(jobId) ?? initJobProgress(jobId);
  jobs.set(jobId, { ...existing, ...overrides, stage, statusText, updatedAt: Date.now() });
}

export function failJobProgress(jobId: string, message: string) {
  setJobStage(jobId, "error", message, { done: true, error: message });
}

export function finishJobProgress(jobId: string, totalBytes?: number) {
  const existing = jobs.get(jobId);
  const bytes = totalBytes && totalBytes > 0 ? totalBytes : existing?.totalBytes ?? existing?.downloadedBytes ?? 0;
  const mb = bytes > 0 ? Number((bytes / (1024 * 1024)).toFixed(2)) : existing?.downloadedMB ?? 0;
  setJobStage(jobId, "done", "Ready!", {
    percent: 100,
    downloadedBytes: bytes,
    totalBytes: bytes > 0 ? bytes : existing?.totalBytes ?? null,
    downloadedMB: mb,
    totalMB: bytes > 0 ? mb : existing?.totalMB ?? null,
    done: true,
  });
}

function unitToBytes(value: number, unit: string): number {
  const u = unit.toLowerCase();
  if (u === "gib" || u === "gb") return value * (u === "gib" ? 1024 ** 3 : 1000 ** 3);
  if (u === "mib" || u === "mb") return value * (u === "mib" ? 1024 ** 2 : 1000 ** 2);
  if (u === "kib" || u === "kb") return value * (u === "kib" ? 1024 : 1000);
  return value;
}

export function parseYtDlpProgressLine(jobId: string, line: string) {
  const trimmed = line.trim();
  if (!trimmed) return;
  if (trimmed.startsWith("LVD_PROG|")) {
    const parts = trimmed.split("|");
    if (parts.length >= 6) {
      const dlRaw = Number(parts[1]);
      const totRaw = Number(parts[2]);
      const estRaw = Number(parts[3]);
      const spdRaw = Number(parts[4]);
      const etaRaw = parts[5] && parts[5] !== "NA" ? parts[5] : null;
      const downloadedBytes = Number.isFinite(dlRaw) && dlRaw > 0 ? dlRaw : 0;
      const totalBytes = Number.isFinite(totRaw) && totRaw > 0 ? totRaw : Number.isFinite(estRaw) && estRaw > 0 ? estRaw : null;
      const speedMBps = Number.isFinite(spdRaw) && spdRaw > 0 ? spdRaw / (1024 * 1024) : 0;
      const percent = totalBytes && totalBytes > 0 ? Math.min(99, Math.max(1, Math.round((downloadedBytes / totalBytes) * 100))) : null;
      const existing = jobs.get(jobId);
      const isHigher = !existing || downloadedBytes > 0;
      if (isHigher) {
        setJobStage(jobId, "downloading", "Downloading media...", {
          downloadedBytes,
          totalBytes,
          downloadedMB: Number((downloadedBytes / (1024 * 1024)).toFixed(2)),
          totalMB: totalBytes ? Number((totalBytes / (1024 * 1024)).toFixed(2)) : null,
          speedMBps: Number(speedMBps.toFixed(2)),
          percent,
          eta: etaRaw,
        });
      }
      return;
    }
  }
  if (/^\[Merger\]/i.test(trimmed)) {
    setJobStage(jobId, "merging", "Merging video & audio...", { percent: 96 });
    return;
  }
  if (/^\[ExtractAudio\]/i.test(trimmed)) {
    setJobStage(jobId, "merging", "Converting audio...", { percent: 95 });
    return;
  }
  const stdMatch = trimmed.match(/\[download\]\s+(\d+(?:\.\d+)?)%\s+of\s+~?(\d+(?:\.\d+)?)\s*(GiB|MiB|KiB|GB|MB|KB|B)(?:\s+at\s+(\d+(?:\.\d+)?)\s*(GiB|MiB|KiB|GB|MB|KB|B)\/s)?(?:\s+ETA\s+([0-9:]+))?/i);
  if (stdMatch) {
    const percent = Math.min(99, Math.round(parseFloat(stdMatch[1])));
    const totalBytes = unitToBytes(parseFloat(stdMatch[2]), stdMatch[3]);
    const downloadedBytes = (percent / 100) * totalBytes;
    const speedBytes = stdMatch[4] && stdMatch[5] ? unitToBytes(parseFloat(stdMatch[4]), stdMatch[5]) : 0;
    setJobStage(jobId, "downloading", "Downloading media...", {
      percent,
      downloadedBytes,
      totalBytes,
      downloadedMB: Number((downloadedBytes / (1024 * 1024)).toFixed(2)),
      totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      speedMBps: Number((speedBytes / (1024 * 1024)).toFixed(2)),
      eta: stdMatch[6] || null,
    });
  }
  const unknownMatch = trimmed.match(/\[download\]\s+(\d+(?:\.\d+)?)\s*(GiB|MiB|KiB|GB|MB|KB|B)\s+at\s+(\d+(?:\.\d+)?)\s*(GiB|MiB|KiB|GB|MB|KB|B)\/s/i);
  if (unknownMatch) {
    const downloadedBytes = unitToBytes(parseFloat(unknownMatch[1]), unknownMatch[2]);
    const speedBytes = unitToBytes(parseFloat(unknownMatch[3]), unknownMatch[4]);
    setJobStage(jobId, "downloading", "Downloading media...", {
      downloadedBytes,
      downloadedMB: Number((downloadedBytes / (1024 * 1024)).toFixed(2)),
      speedMBps: Number((speedBytes / (1024 * 1024)).toFixed(2)),
    });
  }
}
