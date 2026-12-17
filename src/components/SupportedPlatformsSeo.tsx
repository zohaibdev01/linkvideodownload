import React from "react";

const PLATFORM_CARDS = [
  { name: "YouTube Video Downloader", badge: "Videos • Shorts • Audio", desc: "Download public YouTube videos and YouTube Shorts in 1080p Full HD, 720p HD, 480p, 360p MP4, or extract audio-only MP3/M4A directly in your browser.", types: ["Full HD MP4", "YouTube Shorts", "Music / Audio"] },
  { name: "TikTok Video Downloader", badge: "Short Videos • MP4", desc: "Paste any public TikTok video link to save vertical clips in crisp MP4 quality or audio format on Android, iPhone, Windows, and Mac.", types: ["Vertical Clips", "Public Posts", "Audio Only"] },
  { name: "Instagram Video & Reels Downloader", badge: "Reels • Posts • Clips", desc: "Easily download public Instagram Reels, feed videos, and shared video clips in fast mobile-friendly MP4 format without installing an app.", types: ["Instagram Reels", "Feed Videos", "Public Clips"] },
  { name: "Facebook Video Downloader", badge: "Watch • Reels • Pages", desc: "Save public Facebook Watch videos, Facebook Reels, and page video posts in HD or SD quality with live MB progress tracking.", types: ["Facebook Watch", "Public Reels", "HD & SD MP4"] },
  { name: "Snapchat Video Downloader", badge: "Spotlight • Public", desc: "Fetch and download publicly accessible Snapchat Spotlight videos and shared public clips quickly right from your mobile or desktop browser.", types: ["Spotlight", "Public Links", "Fast MP4"] },
  { name: "Twitch Clip & Video Downloader", badge: "Clips • Highlights", desc: "Download public Twitch gaming clips, stream highlights, and supported VOD segments in high resolution with real-time download speed.", types: ["Gaming Clips", "Highlights", "HD MP4"] },
  { name: "LinkedIn Video Downloader", badge: "Feed Posts • Talks", desc: "Save public LinkedIn feed videos, tutorials, and professional talks directly to your device in clean MP4 format for offline viewing.", types: ["Feed Videos", "Tutorials", "MP4 Format"] },
  { name: "X (Twitter) Video Downloader", badge: "Posts • Clips • GIFs", desc: "Paste any public X (Twitter) post link (x.com or twitter.com) to download videos and clips in HD MP4 format fast directly in your browser.", types: ["X Videos", "Twitter Clips", "HD MP4"] },
];

const VIDEO_TYPES = [
  { title: "HD & SD MP4 Videos", detail: "Choose from 1080p Full HD, 720p HD, 480p SD, 360p, or Best Quality depending on the original upload." },
  { title: "Short-Form Vertical Videos", detail: "Download YouTube Shorts, TikTok videos, Instagram Reels, Facebook Reels, and Snapchat Spotlight clips." },
  { title: "Audio-Only Downloads", detail: "Save podcasts, speeches, interviews, and public audio tracks in MP3, M4A, or Opus formats." },
  { title: "Long-Form & Clips", detail: "Works with tutorials, vlogs, gaming clips, lectures, reviews, and public social media posts (up to 500 MB)." },
];

export function SupportedPlatformsSeo() {
  return (
    <div className="space-y-7 sm:space-y-9">
      <section id="supported-platforms" aria-labelledby="supported-platforms-heading" className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="space-y-1.5">
          <h2 id="supported-platforms-heading" className="text-lg font-bold text-slate-900 sm:text-xl">Supported Platforms You Can Download From</h2>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">linkvideodownload supports public video and audio links across 8 major social media platforms — fast, free, and 100% browser-based.</p>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_CARDS.map((p) => (
            <article key={p.name} className="flex flex-col justify-between rounded-xl border border-indigo-100/80 bg-indigo-50/30 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/60">
              <div>
                <span className="inline-block rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-100">{p.badge}</span>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{p.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.desc}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.types.map((t) => (
                  <span key={t} className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium text-slate-700 ring-1 ring-slate-200/80">{t}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="supported-formats" aria-labelledby="supported-formats-heading" className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
        <div className="space-y-1.5">
          <h2 id="supported-formats-heading" className="text-lg font-bold text-slate-900 sm:text-xl">Types of Videos &amp; Formats Supported</h2>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">From vertical mobile clips to full HD widescreen videos and audio-only tracks, pick the exact quality and file size you need.</p>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {VIDEO_TYPES.map((item) => (
            <article key={item.title} className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
            </article>
          ))}
        </div>
        <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
          <strong className="text-slate-800">Note:</strong> linkvideodownload only downloads <strong>publicly accessible</strong> videos and audio. Private accounts, login-only content, paywalled media, and DRM-protected streams are not supported.
        </p>
      </section>
    </div>
  );
}