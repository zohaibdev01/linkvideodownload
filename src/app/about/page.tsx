import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about linkvideodownload, a fast, mobile-friendly browser tool for downloading publicly available videos and audio with live MB progress tracking.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About Us | linkvideodownload", description: "Fast, privacy-conscious online video and audio downloader supporting public links from major social platforms.", url: "/about" },
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-900">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">About linkvideodownload</span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">About Us</h1>
            <p className="text-sm text-slate-500">Simple, fast, and browser-based video downloading for everyone.</p>
          </header>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">Who We Are</h2>
            <p><strong>linkvideodownload</strong> is a lightweight, web-based utility designed to help users save publicly available videos and audio directly from supported social media platforms without installing software or browser extensions.</p>
            <p>Whether you are on a phone, tablet, or desktop, our interface adapts cleanly to your screen and shows real-time download progress in MB, percentage, and speed (MB/s).</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">What Makes Us Fast &amp; Safe</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Fast Metadata Fetching:</strong> Smart caching and streamlined extraction return available video and audio formats quickly.</li>
              <li><strong>Live Progress Tracking:</strong> Track downloaded MB, total file size, percentage complete, and speed in real time.</li>
              <li><strong>No Persistent Server Storage:</strong> Temporary files used during stream processing are deleted immediately once the download finishes or is cancelled.</li>
              <li><strong>Public Links Only:</strong> We strictly respect private accounts, login walls, and DRM-protected media.</li>
            </ul>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">Supported Platforms</h2>
            <p>linkvideodownload supports public links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, and LinkedIn.</p>
          </section>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <Link href="/#downloader" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Try Video Downloader</Link>
            <Link href="/contact" className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Contact Us</Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}