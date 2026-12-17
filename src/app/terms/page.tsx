import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Review the Terms and Conditions governing the use of linkvideodownload, including acceptable use, copyright rules, and service limits.",
  alternates: { canonical: "/terms" },
  openGraph: { title: "Terms and Conditions | linkvideodownload", description: "Rules and guidelines for using the linkvideodownload online video and audio downloader.", url: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-900">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Service Agreement</span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Terms and Conditions</h1>
            <p className="text-xs text-slate-500">Last updated: December 17, 2026</p>
          </header>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
            <p>By accessing or using <strong>linkvideodownload</strong>, you agree to comply with these Terms and Conditions and all applicable laws.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">2. Acceptable Use</h2>
            <p>You may only submit publicly accessible links for content you own, have permission to download, or are legally entitled to save. You may not:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Download copyrighted material without authorization from the rights holder.</li>
              <li>Attempt to bypass private accounts, login walls, paywalls, or DRM protection.</li>
              <li>Use automated bots or excessive requests to overload the service.</li>
            </ul>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">3. Service Limits</h2>
            <p>Downloads are subject to file size limits (currently 500 MB per file), timeout limits, and per-IP rate limiting.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">4. Limitation of Liability</h2>
            <p>linkvideodownload is provided &ldquo;as is&rdquo; without warranties of uptime, speed, or format compatibility.</p>
          </section>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5 text-xs font-semibold">
            <Link href="/privacy" className="text-indigo-700 hover:underline">Privacy Policy</Link>
            <span className="text-slate-300">•</span>
            <Link href="/disclaimer" className="text-indigo-700 hover:underline">Disclaimer</Link>
            <span className="text-slate-300">•</span>
            <Link href="/dmca" className="text-indigo-700 hover:underline">DMCA</Link>
            <span className="text-slate-300">•</span>
            <Link href="/contact" className="text-indigo-700 hover:underline">Contact Us</Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}