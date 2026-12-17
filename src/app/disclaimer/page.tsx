import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: "Read the linkvideodownload disclaimer regarding third-party platforms, copyright ownership, and acceptable use of public media links.",
  alternates: { canonical: "/disclaimer" },
  openGraph: { title: "Disclaimer | linkvideodownload", description: "Important legal disclaimer regarding third-party media links and copyright responsibilities on linkvideodownload.", url: "/disclaimer" },
};

export default function DisclaimerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-900">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Legal Notice</span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Disclaimer</h1>
            <p className="text-xs text-slate-500">Last updated: December 17, 2026</p>
          </header>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">1. No Affiliation with Third-Party Platforms</h2>
            <p><strong>linkvideodownload</strong> is an independent web utility and is not affiliated with, endorsed by, or officially connected to YouTube, Google, TikTok, ByteDance, Instagram, Facebook, Meta, Snapchat, Twitch, Amazon, LinkedIn, or Microsoft.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">2. No Hosted Content</h2>
            <p>linkvideodownload does not host, archive, index, or permanently store any copyrighted videos, audio files, or thumbnails on its servers.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">3. User Responsibility</h2>
            <p>Users are solely responsible for ensuring they have the legal right or permission to download and use any media obtained through linkvideodownload.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">4. &ldquo;As Is&rdquo; Availability</h2>
            <p>This website is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind. Download speeds and formats depend on third-party source servers.</p>
          </section>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5 text-xs font-semibold">
            <Link href="/terms" className="text-indigo-700 hover:underline">Terms and Conditions</Link>
            <span className="text-slate-300">•</span>
            <Link href="/privacy" className="text-indigo-700 hover:underline">Privacy Policy</Link>
            <span className="text-slate-300">•</span>
            <Link href="/dmca" className="text-indigo-700 hover:underline">DMCA</Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}