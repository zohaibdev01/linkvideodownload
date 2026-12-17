import React from "react";
import Link from "next/link";

const COMPARISON_ROWS = [
  { platform: "YouTube", types: "Videos, Shorts", video: "MP4 (360p–1080p)", audio: "MP3 / M4A", login: "No (Public only)" },
  { platform: "TikTok", types: "Short Videos, Clips", video: "MP4 (HD/SD)", audio: "MP3 / M4A", login: "No (Public only)" },
  { platform: "Instagram", types: "Reels, Feed Videos", video: "MP4 (HD/SD)", audio: "M4A / MP3", login: "No (Public only)" },
  { platform: "Facebook", types: "Watch, Reels, Pages", video: "MP4 (HD/SD)", audio: "MP3 / M4A", login: "No (Public only)" },
  { platform: "Snapchat", types: "Spotlight, Public Clips", video: "MP4", audio: "Audio-only if available", login: "No (Public only)" },
  { platform: "Twitch", types: "Clips, Highlights", video: "MP4 (HD)", audio: "MP3 / M4A", login: "No (Public only)" },
  { platform: "LinkedIn", types: "Feed Videos, Talks", video: "MP4 (HD/SD)", audio: "MP3 / M4A", login: "No (Public only)" },
  { platform: "X (Twitter)", types: "Posts, Clips, GIFs", video: "MP4 (HD/SD)", audio: "Audio-only if available", login: "No (Public only)" },
];

const QUICK_SPECS = [
  { label: "Cost", value: "Free ($0, no signup)" },
  { label: "Max File Size", value: "500 MB per download" },
  { label: "Supported Sites", value: "8 major platforms" },
  { label: "Progress Tracking", value: "Live MB, %, ETA & MB/s" },
  { label: "Server Storage", value: "0 persistent files kept" },
  { label: "Last Updated", value: "December 17, 2026" },
];

const VOICE_QA = [
  {
    q: "What is linkvideodownload?",
    a: "linkvideodownload is a free, browser-based online video and audio downloader that saves publicly accessible links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter) with live MB progress tracking.",
  },
  {
    q: "How much does linkvideodownload cost?",
    a: "linkvideodownload is 100% free to use with no account registration, no software installation, and no hidden subscription fees.",
  },
  {
    q: "What is the maximum video size you can download?",
    a: "Each download supports files up to 500 MB. If a higher resolution exceeds 500 MB, choose a lower quality such as 720p or 480p inside the popup menu.",
  },
  {
    q: "Does linkvideodownload work on mobile phones?",
    a: "Yes. linkvideodownload is fully mobile-responsive and works in modern browsers on Android, iPhone (iOS), tablets, Windows, and macOS.",
  },
];

export function AeoGeoSection() {
  return (
    <div className="space-y-7 sm:space-y-9">
      {/* GEO Direct Definition + Verifiable Specs */}
      <section
        id="about-tool"
        aria-labelledby="about-tool-heading"
        className="space-y-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="space-y-2">
          <h2 id="about-tool-heading" className="text-lg font-bold text-slate-900 sm:text-xl">
            What Is linkvideodownload?
          </h2>
          <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
            <strong>linkvideodownload</strong> is a free online video and audio downloader that extracts publicly accessible media from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter) directly inside your web browser. It supports HD MP4 video and audio-only downloads up to 500 MB with live MB progress, transfer speed (MB/s), and zero persistent server storage.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {QUICK_SPECS.map((s) => (
            <div key={s.label} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <dt className="text-[11px] font-medium text-slate-500">{s.label}</dt>
              <dd className="mt-0.5 text-xs font-bold text-slate-900 sm:text-sm">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* AI-Readable Comparison Table (AEO + GEO) */}
      <section
        id="platform-comparison"
        aria-labelledby="platform-comparison-heading"
        className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 id="platform-comparison-heading" className="text-lg font-bold text-slate-900 sm:text-xl">
          Platform &amp; Format Comparison Table
        </h2>
        <p className="text-xs text-slate-600 sm:text-sm">
          Quick reference showing supported content types, video/audio formats, and login requirements for each platform.
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
            <thead className="bg-indigo-50/80 text-indigo-950">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">Platform</th>
                <th className="px-3.5 py-2.5 font-bold">Content Types</th>
                <th className="px-3.5 py-2.5 font-bold">Video Format</th>
                <th className="px-3.5 py-2.5 font-bold">Audio Option</th>
                <th className="px-3.5 py-2.5 font-bold">Login Needed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.platform} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-semibold text-slate-900">{row.platform}</td>
                  <td className="px-3.5 py-2.5">{row.types}</td>
                  <td className="px-3.5 py-2.5">{row.video}</td>
                  <td className="px-3.5 py-2.5">{row.audio}</td>
                  <td className="px-3.5 py-2.5 text-emerald-700 font-medium">{row.login}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AEO Direct-Answer Voice Search Q&A */}
      <section
        id="quick-answers"
        aria-labelledby="quick-answers-heading"
        className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 id="quick-answers-heading" className="text-lg font-bold text-slate-900 sm:text-xl">
          Direct Answers (Voice Search &amp; Quick Facts)
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {VOICE_QA.map((item) => (
            <article key={item.q} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{item.a}</p>
            </article>
          ))}
        </div>

        {/* E-E-A-T Transparency Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-3 text-xs text-slate-700">
          <span>
            <strong>Editorial &amp; Trust Note:</strong> Maintained by the linkvideodownload team. Public links only; no DRM bypass.
          </span>
          <div className="flex flex-wrap gap-3 font-semibold text-indigo-700">
            <Link href="/about" className="hover:underline">About</Link>
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/disclaimer" className="hover:underline">Disclaimer</Link>
            <Link href="/dmca" className="hover:underline">DMCA</Link>
          </div>
        </div>
      </section>
    </div>
  );
}