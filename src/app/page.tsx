import React, { Suspense } from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { DownloaderClient } from "@/components/DownloaderClient";
import {
  SITE_NAME,
  SITE_URL,
  PUBLISHED_DATE,
  MODIFIED_DATE,
  buildPageMetadata,
  safeJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "linkvideodownload — Fast Free Online Video Downloader (HD MP4 & MP3)",
  description:
    "Download public videos and audio online fast from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter). Track live MB download progress in your browser.",
  path: "/",
  keywords: [
    "linkvideodownload",
    "online video downloader",
    "free video downloader",
    "YouTube video downloader",
    "TikTok video downloader",
    "Instagram Reels downloader",
    "Facebook video downloader",
    "Snapchat video downloader",
    "Twitch clip downloader",
    "LinkedIn video downloader",
    "X Twitter video downloader",
    "MP4 video downloader",
    "MP3 audio downloader",
  ],
});

const PLATFORMS = [
  "YouTube",
  "TikTok",
  "Instagram",
  "Facebook",
  "Snapchat",
  "Twitch",
  "LinkedIn",
  "X (Twitter)",
];

const COMPARISON_ROWS = [
  { platform: "YouTube", content: "Videos, Shorts", formats: "MP4 (360p–1080p), MP3/M4A", maxLimit: "500 MB", login: "No" },
  { platform: "TikTok", content: "Short vertical clips", formats: "MP4 (HD/SD), Audio", maxLimit: "500 MB", login: "No" },
  { platform: "Instagram", content: "Reels, feed videos", formats: "MP4 (HD/SD), M4A", maxLimit: "500 MB", login: "No" },
  { platform: "Facebook", content: "Watch, Reels, Pages", formats: "MP4 (HD/SD), MP3/M4A", maxLimit: "500 MB", login: "No" },
  { platform: "Snapchat", content: "Spotlight, public clips", formats: "MP4", maxLimit: "500 MB", login: "No" },
  { platform: "Twitch", content: "Clips, highlights", formats: "MP4 (HD), Audio", maxLimit: "500 MB", login: "No" },
  { platform: "LinkedIn", content: "Feed videos, talks", formats: "MP4 (HD/SD), Audio", maxLimit: "500 MB", login: "No" },
  { platform: "X (Twitter)", content: "Posts, clips, GIFs", formats: "MP4 (HD/SD)", maxLimit: "500 MB", login: "No" },
];

const FAQS = [
  { q: "What is linkvideodownload?", a: "linkvideodownload is a free, browser-based online video and audio downloader that extracts publicly accessible media from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter)." },
  { q: "Which platforms are supported?", a: "It supports 8 major platforms: YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter). Only publicly accessible links are allowed." },
  { q: "Is linkvideodownload free to use?", a: "Yes. It is 100% free ($0), requires no account registration, and works directly in desktop, tablet, and mobile web browsers." },
  { q: "What video and audio formats can I download?", a: "You can choose MP4 video (typically 360p, 480p, 720p HD, 1080p Full HD, or Best Quality) and audio-only formats such as MP3, M4A, or Opus where available." },
  { q: "How do I see download progress and file size in MB?", a: "When you click Download, a live green progress bar tracks downloaded MB, total MB (when reported), percentage complete, ETA, and real-time speed in MB/s." },
  { q: "What is the maximum allowed file size?", a: "Each download is capped at 500 MB. For longer HD videos, choose 720p or 480p in the quality dropdown to stay under the limit." },
  { q: "Does linkvideodownload store downloaded videos on its server?", a: "No. Temporary processing files are created only while merging or streaming your request and are deleted automatically as soon as the transfer closes." },
  { q: "Why do private, login-only, or DRM videos fail?", a: "The tool only accesses publicly reachable media URLs. It does not bypass authentication, private account restrictions, paywalls, or DRM protection." },
  { q: "Does it work on Android, iPhone, and tablets?", a: "Yes. The interface uses responsive mobile-first layouts and touch-friendly controls that work smoothly on Android, iOS, tablets, Windows, and macOS." },
  { q: "How can I estimate a video download time?", a: "Divide the file size in megabytes (MB) by your download speed in megabytes per second (MB/s). For example, a 60 MB video at 5 MB/s takes about 12 seconds." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "en",
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: "linkvideodownload — Fast Free Online Video Downloader",
      description:
        "Download public videos and audio from 8 platforms in HD MP4 or audio-only formats up to 500 MB with live MB progress tracking.",
      datePublished: PUBLISHED_DATE,
      dateModified: MODIFIED_DATE,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any (Web Browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/70 via-white to-emerald-50/40 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <SiteHeader />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-7 px-4 py-8 sm:gap-9 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-center text-xs text-slate-500">
          <ol className="inline-flex items-center gap-1.5">
            <li aria-current="page" className="font-semibold text-indigo-700">Home</li>
            <li aria-hidden="true">•</li>
            <li>Last updated <time dateTime={MODIFIED_DATE}>{MODIFIED_DATE}</time></li>
          </ol>
        </nav>

        <header className="space-y-3 text-center">
          <span className="inline-block rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-[11px] font-semibold text-indigo-700 sm:text-xs">
            linkvideodownload • Fast Browser Video &amp; Audio Downloader
          </span>
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            Online Video Downloader for Social Media Links
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Download public videos and audio fast from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter) with HD quality selection, live MB progress tracking, and zero server disk retention.
          </p>
          <div className="flex flex-wrap justify-center gap-1.5 pt-2 sm:gap-2">
            {PLATFORMS.map((platform) => (
              <span key={platform} className="rounded-full border border-indigo-100 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-900 shadow-sm sm:px-3.5 sm:text-xs">
                {platform}
              </span>
            ))}
          </div>
        </header>

        <section id="downloader" aria-label="Video Link Downloader">
          <Suspense fallback={<div className="mx-auto h-32 w-full max-w-2xl animate-pulse rounded-2xl bg-white/80 shadow-sm" />}>
            <DownloaderClient />
          </Suspense>
        </section>

        <article className="space-y-7 sm:space-y-9">
          {/* Quick Answer Box (Featured Snippets / AEO) */}
          <section id="quick-answer" aria-labelledby="quick-answer-heading" className="space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
            <h2 id="quick-answer-heading" className="text-sm font-bold text-indigo-950 sm:text-base">Quick Answer</h2>
            <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
              <strong>linkvideodownload</strong> saves publicly accessible videos and audio from <strong>8 platforms</strong> (YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X/Twitter) in HD MP4 or audio-only formats up to <strong>500 MB</strong>, with live MB progress and zero persistent server storage. See our{" "}
              <Link href="/privacy" className="font-semibold text-indigo-700 underline">Privacy Policy</Link>{" "}
              and{" "}
              <Link href="/disclaimer" className="font-semibold text-indigo-700 underline">Disclaimer</Link>.
            </p>
          </section>

          {/* How To Download */}
          <section id="how-to-download" aria-labelledby="how-to-heading" className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="how-to-heading" className="text-lg font-bold text-slate-900 sm:text-xl">How to Download Videos with linkvideodownload</h2>
            <div className="grid gap-3.5 sm:grid-cols-3 sm:gap-4">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <span className="inline-block rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">Step 1</span>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">Paste Public Link</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">Copy a public URL from any of the 8 supported platforms and tap Fetch Video.</p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                <span className="inline-block rounded-md bg-amber-600 px-2 py-0.5 text-xs font-bold text-white">Step 2</span>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">Pick Video or Audio Quality</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">Choose HD MP4 resolution or audio-only quality inside the popup window.</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <span className="inline-block rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">Step 3</span>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">Track Live MB &amp; Save</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">Watch the live green bar, MB downloaded, and speed in MB/s as the file saves.</p>
              </div>
            </div>
          </section>

          {/* Comparison Data Table */}
          <section id="supported-platforms" aria-labelledby="platform-matrix-heading" className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="platform-matrix-heading" className="text-lg font-bold text-slate-900 sm:text-xl">Supported Platforms Comparison Table</h2>
            <p className="text-xs text-slate-600 sm:text-sm">Structured breakdown of supported content types, formats, limits, and login requirements.</p>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-900">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5 font-bold">Platform</th>
                    <th scope="col" className="px-3.5 py-2.5 font-bold">Content Types</th>
                    <th scope="col" className="px-3.5 py-2.5 font-bold">Output Formats</th>
                    <th scope="col" className="px-3.5 py-2.5 font-bold">Max Limit</th>
                    <th scope="col" className="px-3.5 py-2.5 font-bold">Login Needed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.platform} className="hover:bg-slate-50/70">
                      <th scope="row" className="px-3.5 py-2.5 font-semibold text-slate-900">{row.platform}</th>
                      <td className="px-3.5 py-2.5">{row.content}</td>
                      <td className="px-3.5 py-2.5">{row.formats}</td>
                      <td className="px-3.5 py-2.5">{row.maxLimit}</td>
                      <td className="px-3.5 py-2.5 font-medium text-emerald-700">{row.login}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 10 Open FAQs (<details open>) */}
          <section id="faq" aria-labelledby="faq-heading" className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="faq-heading" className="text-lg font-bold text-slate-900 sm:text-xl">Frequently Asked Questions</h2>
            <div className="space-y-2.5">
              {FAQS.map((item) => (
                <details key={item.q} open className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <summary className="cursor-pointer text-sm font-bold text-slate-900">{item.q}</summary>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-sm">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

                    {/* Why Choose Us (Trust & Feature Highlights) */}
          <section id="why-choose-us" aria-labelledby="why-choose-heading" className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="why-choose-heading" className="text-lg font-bold text-slate-900 sm:text-xl">Why Choose linkvideodownload?</h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
                <h3 className="text-sm font-bold text-indigo-950">Fast &amp; Simple</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">Paste any public link, pick HD video or audio quality, and start downloading in seconds with zero signups or popups.</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                <h3 className="text-sm font-bold text-emerald-950">Live MB Progress Bar</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">Track exact megabytes downloaded, total file size, percentage complete, ETA, and real-time speed in MB/s.</p>
              </div>
              <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
                <h3 className="text-sm font-bold text-sky-950">Privacy-First Design</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">No account needed and zero persistent server storage. Temporary files are removed automatically after each transfer.</p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
                <h3 className="text-sm font-bold text-amber-950">Desktop, Tablet &amp; Mobile</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">Works smoothly on Windows, Mac, Android, and iPhone browsers with touch-friendly controls and no software install.</p>
              </div>
            </div>
          </section>

          {/* Bottom Card-Grid Internal Links */}
          <section aria-labelledby="explore-heading" className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="explore-heading" className="text-base font-bold text-slate-900">Explore linkvideodownload</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Link href="/about" className="rounded-xl border border-slate-200 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                <h3 className="text-sm font-bold text-slate-900">About Us</h3>
                <p className="mt-1 text-xs text-slate-600">How our fast browser downloader works.</p>
              </Link>
              <Link href="/contact" className="rounded-xl border border-slate-200 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                <h3 className="text-sm font-bold text-slate-900">Contact Us</h3>
                <p className="mt-1 text-xs text-slate-600">Support, bug reports &amp; feedback.</p>
              </Link>
              <Link href="/privacy" className="rounded-xl border border-slate-200 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                <h3 className="text-sm font-bold text-slate-900">Privacy Policy</h3>
                <p className="mt-1 text-xs text-slate-600">Zero persistent server media storage.</p>
              </Link>
            </div>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}