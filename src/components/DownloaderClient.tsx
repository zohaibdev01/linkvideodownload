"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";

interface VideoFormat {
  format_id: string;
  ext: string;
  resolution: string;
  filesize: number | null;
  kind?: "video" | "audio";
}

interface VideoInfo {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  extractor: string;
  formats: VideoFormat[];
}

const FALLBACK_VIDEO_FORMATS: VideoFormat[] = [
  { format_id: "best", ext: "mp4", resolution: "Best Video Quality", filesize: null, kind: "video" },
  { format_id: "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best", ext: "mp4", resolution: "1080p Full HD", filesize: null, kind: "video" },
  { format_id: "bestvideo[height<=720]+bestaudio/best[height<=720]/best", ext: "mp4", resolution: "720p HD", filesize: null, kind: "video" },
  { format_id: "bestvideo[height<=480]+bestaudio/best[height<=480]/best", ext: "mp4", resolution: "480p SD", filesize: null, kind: "video" },
  { format_id: "bestvideo[height<=360]+bestaudio/best[height<=360]/best", ext: "mp4", resolution: "360p", filesize: null, kind: "video" },
];

const AUDIO_FORMATS: VideoFormat[] = [
  { format_id: "audio-best", ext: "mp3", resolution: "Audio Only — Best Quality", filesize: null, kind: "audio" },
  { format_id: "bestaudio[abr<=128]/bestaudio/best", ext: "mp3", resolution: "Audio Only — 128 kbps", filesize: null, kind: "audio" },
  { format_id: "bestaudio[abr<=64]/bestaudio/best", ext: "mp3", resolution: "Audio Only — 64 kbps", filesize: null, kind: "audio" },
];

function formatSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "Auto size";
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${(bytes / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`;
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const totalSec = Math.round(seconds);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function makeJobId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `lvd_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function DownloaderClient() {
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [thumbBroken, setThumbBroken] = useState(false);
  const [formatId, setFormatId] = useState("best");
  const [loading, setLoading] = useState(false);
  const [fetchElapsedSec, setFetchElapsedSec] = useState(0);
  const [streaming, setStreaming] = useState(false);
  const [received, setReceived] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [serverPct, setServerPct] = useState<number | null>(null);
  const [speedMBps, setSpeedMBps] = useState<number>(0);
  const [etaText, setEtaText] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedFile, setSavedFile] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const pollRef = useRef<number | null>(null);

  const selectableFormats = useMemo<VideoFormat[]>(() => {
    const rawFormats = Array.isArray(info?.formats) ? info.formats : [];
    const seenIds = new Set<string>();
    const combined: VideoFormat[] = [];
    if (rawFormats.length > 0) {
      for (const f of rawFormats) {
        if (!f?.format_id || seenIds.has(f.format_id)) continue;
        seenIds.add(f.format_id);
        const isAudio =
          f.kind === "audio" ||
          /audio/i.test(f.resolution || "") ||
          ["mp3", "m4a", "aac", "opus", "ogg", "wav"].includes((f.ext || "").toLowerCase());
        combined.push({ ...f, kind: isAudio ? "audio" : "video" });
      }
    } else {
      for (const f of FALLBACK_VIDEO_FORMATS) {
        if (f.format_id === "best") continue;
        seenIds.add(f.format_id);
        combined.push(f);
      }
    }
    if (!combined.some((item) => item.kind === "audio")) {
      for (const af of AUDIO_FORMATS) {
        if (!seenIds.has(af.format_id)) {
          seenIds.add(af.format_id);
          combined.push(af);
        }
      }
    }
    return combined;
  }, [info]);

  const videoOptions = useMemo(() => selectableFormats.filter((f) => f.kind !== "audio"), [selectableFormats]);
  const audioOptions = useMemo(() => selectableFormats.filter((f) => f.kind === "audio"), [selectableFormats]);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefill = new URLSearchParams(window.location.search).get("url");
    if (prefill) setUrl(prefill);
  }, []);

  useEffect(() => {
    if (!loading) return;
    setFetchElapsedSec(0);
    const id = window.setInterval(() => setFetchElapsedSec((p) => p + 1), 1000);
    return () => window.clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (!streaming) return;
    setElapsedSec(0);
    const id = window.setInterval(() => setElapsedSec((p) => p + 1), 1000);
    return () => window.clearInterval(id);
  }, [streaming]);

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !streaming) setModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, streaming]);

  async function handleFetch(e: React.FormEvent) {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!cleanUrl) return;

    setError(null); setSavedFile(null); setStatusNote(null); setInfo(null);
    setModalOpen(false); setThumbBroken(false); setFormatId("best");
    setTotal(null); setReceived(0); setServerPct(null); setSpeedMBps(0); setEtaText(null);
    setLoading(true);

    try {
      const res = await fetch("/api/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cleanUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Failed to fetch video info (${res.status}).`);
      if (!data || typeof data.title !== "string") throw new Error("Invalid response received from server.");

      const mergedFormats: VideoFormat[] = [
        ...(Array.isArray(data.formats) ? data.formats : []),
        ...(Array.isArray(data.audioFormats)
          ? data.audioFormats.map((af: VideoFormat) => ({ ...af, kind: "audio" as const }))
          : []),
      ];

      setInfo({
        title: data.title,
        thumbnail: data.thumbnail ?? null,
        duration: typeof data.duration === "number" ? data.duration : null,
        extractor: typeof data.extractor === "string" ? data.extractor : "Media",
        formats: mergedFormats,
      });
      setFormatId("best");
      setModalOpen(true);
    } catch (err: any) {
      setError(err?.message || "Failed to fetch video info.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload() {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;

    stopPolling();
    setError(null); setSavedFile(null); setStatusNote("Connecting...");
    setStreaming(true); setReceived(0); setServerPct(null);
    setSpeedMBps(0); setEtaText(null); setElapsedSec(0);

    const chosen = formatId === "best" ? undefined : selectableFormats.find((f) => f.format_id === formatId);
    const isAudioSelection = formatId === "audio-best" || formatId.startsWith("bestaudio") || chosen?.kind === "audio";
    const chosenExt = chosen?.ext || (isAudioSelection ? "mp3" : "mp4");
    setTotal(chosen?.filesize && chosen.filesize > 0 ? chosen.filesize : null);

    const controller = new AbortController();
    abortRef.current = controller;
    const jobId = makeJobId();
    let streamingPhaseStarted = false;

    pollRef.current = window.setInterval(async () => {
      if (streamingPhaseStarted) return;
      try {
        const pRes = await fetch(`/api/progress?id=${encodeURIComponent(jobId)}`, { cache: "no-store" });
        if (!pRes.ok || streamingPhaseStarted) return;
        const p = await pRes.json();
        if (streamingPhaseStarted) return;
        if (typeof p.statusText === "string" && p.statusText) setStatusNote(p.statusText);
        if (typeof p.downloadedBytes === "number" && p.downloadedBytes > 0) setReceived(p.downloadedBytes);
        if (typeof p.totalBytes === "number" && p.totalBytes > 0) setTotal(p.totalBytes);
        if (typeof p.percent === "number") setServerPct(Math.min(99, Math.max(0, p.percent)));
        if (typeof p.speedMBps === "number" && p.speedMBps >= 0) setSpeedMBps(p.speedMBps);
        setEtaText(typeof p.eta === "string" && p.eta ? p.eta : null);
      } catch {}
    }, 400);

    try {
      const params = new URLSearchParams({
        url: cleanUrl,
        format_id: formatId,
        title: info?.title || (isAudioSelection ? "audio" : "video"),
        ext: chosenExt,
        job: jobId,
      });

      const res = await fetch(`/api/download?${params.toString()}`, { signal: controller.signal });
      const contentTypeHeader = res.headers.get("Content-Type") || "";
      if (!res.ok || contentTypeHeader.includes("application/json")) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `Download failed (${res.status}).`);
      }

      streamingPhaseStarted = true;
      stopPolling();

      const contentLenHeader = res.headers.get("Content-Length");
      let totalBytes: number | null = chosen?.filesize && chosen.filesize > 0 ? chosen.filesize : null;
      if (contentLenHeader) {
        const parsedLen = Number(contentLenHeader);
        if (Number.isFinite(parsedLen) && parsedLen > 0) {
          totalBytes = parsedLen;
          setTotal(parsedLen);
        }
      }

      const disp = res.headers.get("Content-Disposition") || "";
      const match = disp.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `${isAudioSelection ? "audio" : "video"}.${chosenExt}`;

      setStatusNote("Downloading to device...");
      setEtaText(null);

      const transferStart = performance.now();
      let lastUiUpdate = 0;
      let bytesReceived = 0;
      const chunks: Uint8Array[] = [];

      if (res.body) {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            chunks.push(value);
            bytesReceived += value.byteLength;
            const now = performance.now();
            if (now - lastUiUpdate >= 80) {
              lastUiUpdate = now;
              const elapsed = Math.max(0.1, (now - transferStart) / 1000);
              setReceived(bytesReceived);
              setSpeedMBps(bytesReceived / (1024 * 1024) / elapsed);
              if (totalBytes && totalBytes > 0) {
                setServerPct(Math.min(100, Math.round((bytesReceived / totalBytes) * 100)));
              }
            }
          }
        }
      } else {
        const arr = new Uint8Array(await res.arrayBuffer());
        chunks.push(arr);
        bytesReceived = arr.byteLength;
      }

      if (bytesReceived === 0) throw new Error("No media data received. Please try another quality.");

      const finalElapsed = Math.max(0.1, (performance.now() - transferStart) / 1000);
      setReceived(bytesReceived);
      setTotal(bytesReceived);
      setServerPct(100);
      setSpeedMBps(bytesReceived / (1024 * 1024) / finalElapsed);
      setStatusNote("Saving file...");

      const mimeType = contentTypeHeader || (isAudioSelection ? "audio/mp4" : "video/mp4");
      const blob = new Blob(chunks as BlobPart[], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

      setSavedFile(filename);
      setStatusNote(null);
    } catch (err: any) {
      setStatusNote(null);
      setError(err?.name === "AbortError" ? "Download cancelled." : err?.message || "Download failed.");
    } finally {
      stopPolling();
      setStreaming(false);
      abortRef.current = null;
    }
  }

  const pct =
    serverPct !== null
      ? Math.min(100, Math.max(0, serverPct))
      : total && total > 0 && received > 0
        ? Math.min(100, Math.round((received / total) * 100))
        : null;

  const receivedMB = (received / (1024 * 1024)).toFixed(2);
  const totalMB = total && total > 0 ? (total / (1024 * 1024)).toFixed(2) : null;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <form onSubmit={handleFetch} className="rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-md shadow-indigo-950/5 sm:p-6">
        <label htmlFor="url" className="mb-2 block text-sm font-semibold text-slate-800">Paste Video Link Here</label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            id="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            required
            placeholder="Paste YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, or X (Twitter) URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading || streaming}
            className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading || streaming}
            className="min-h-[46px] w-full shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-50 sm:w-auto"
          >
            {loading ? "Fetching..." : "Fetch Video"}
          </button>
        </div>
      </form>

      {error && !modalOpen && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">{error}</div>
      )}

      {savedFile && !modalOpen && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          Downloaded: <strong className="break-all">{savedFile}</strong>
        </div>
      )}

      {info && !modalOpen && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{info.title}</p>
            <p className="text-xs font-medium text-emerald-700">{info.extractor}</p>
          </div>
          <button
            type="button"
            onClick={() => { setError(null); setModalOpen(true); }}
            className="min-h-[40px] w-full shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 sm:w-auto"
          >
            Select Quality
          </button>
        </div>
      )}

      {loading && (
        <div role="status" aria-live="polite" aria-label="Fetching video" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs space-y-3 rounded-2xl border border-indigo-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="text-sm font-semibold text-slate-900">Fetching Video Info...</p>
            <p className="text-xs text-slate-500">Please wait ({fetchElapsedSec}s)</p>
          </div>
        </div>
      )}

      {modalOpen && info && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quality-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-2 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(e) => { if (e.target === e.currentTarget && !streaming) setModalOpen(false); }}
        >
          <div className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-indigo-100 bg-white p-4 shadow-2xl sm:p-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{info.extractor}</span>
                <h2 id="quality-modal-title" className="mt-1 text-base font-bold text-slate-900">Select Quality &amp; Download</h2>
              </div>
              <button
                type="button"
                disabled={streaming}
                onClick={() => setModalOpen(false)}
                aria-label="Close popup"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {info.thumbnail && !thumbBroken && (
                <img
                  src={info.thumbnail}
                  alt={`${info.title} preview thumbnail`}
                  onError={() => setThumbBroken(true)}
                  className="h-36 w-full shrink-0 rounded-xl bg-slate-100 object-cover sm:h-24 sm:w-32"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-slate-900">{info.title}</p>
                {info.duration ? <p className="mt-1 text-xs text-slate-500">Duration: {formatDuration(info.duration)}</p> : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="modal-quality" className="block text-xs font-semibold text-slate-700">Video / Audio Quality</label>
              <select
                id="modal-quality"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value)}
                disabled={streaming}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <optgroup label="Video Quality">
                  <option value="best">Best Quality (Recommended)</option>
                  {videoOptions.map((f) => (
                    <option key={f.format_id} value={f.format_id}>
                      {f.resolution} ({f.ext.toUpperCase()}) — {formatSize(f.filesize)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Audio Only">
                  {audioOptions.map((f) => (
                    <option key={f.format_id} value={f.format_id}>
                      {f.resolution} ({f.ext.toUpperCase()}) — {formatSize(f.filesize)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
            {savedFile && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                Downloaded: <strong className="break-all">{savedFile}</strong>
              </div>
            )}

            {streaming && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700">
                    {statusNote || "Downloading..."} ({elapsedSec}s{etaText ? ` • ETA ${etaText}` : ""})
                  </span>
                  <span className="font-mono font-bold text-emerald-800">
                    {receivedMB} MB{totalMB ? ` / ${totalMB} MB` : ""}{pct !== null ? ` (${pct}%)` : ""}
                  </span>
                </div>
                <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined} aria-label="Download progress" className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                  {pct !== null && pct > 0 ? (
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-150 ease-out" style={{ width: `${pct}%` }} />
                  ) : (
                    <div className="lvd-progress-indeterminate h-full rounded-full bg-gradient-to-r from-emerald-400 via-emerald-600 to-emerald-400" />
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700">
                  <span>Speed: {speedMBps.toFixed(2)} MB/s</span>
                  <span>{pct !== null && pct > 0 ? `${pct}% complete` : "Preparing stream..."}</span>
                </div>
              </div>
            )}

            <div>
              {!streaming ? (
                <button type="button" onClick={handleDownload} className="min-h-[46px] w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]">
                  Download
                </button>
              ) : (
                <button type="button" onClick={() => { stopPolling(); abortRef.current?.abort(); }} className="min-h-[46px] w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700">
                  Cancel Download
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}