import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "support@linkvideodownload.com";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read how linkvideodownload handles submitted URLs, temporary processing files, logs, and cookies to protect your privacy.",
  alternates: { canonical: "/privacy" },
  openGraph: { title: "Privacy Policy | linkvideodownload", description: "Privacy practices for linkvideodownload: zero persistent media storage and minimal logging.", url: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-900">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Privacy &amp; Data</span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Privacy Policy</h1>
            <p className="text-xs text-slate-500">Last updated: December 17, 2026</p>
          </header>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">1. Information We Process</h2>
            <p>When you paste a public video link into <strong>linkvideodownload</strong>, we temporarily process that URL solely to fetch available format metadata and stream your selected media file to your browser. We do not require account registration or payment details.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">2. Zero Persistent Media Storage</h2>
            <p>Downloaded video and audio files are never permanently stored on our servers. Temporary processing files are automatically deleted as soon as the transfer stream closes or encounters an error.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">3. Technical &amp; Rate-Limit Data</h2>
            <p>To prevent abuse and keep speeds fast, our server temporarily stores IP-based request counters in memory for short rate-limiting windows and may cache public video metadata briefly (up to 5 minutes) in memory.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">4. Cookies &amp; Third-Party Services</h2>
            <p>linkvideodownload does not set tracking cookies for profiling. If optional advertising scripts are enabled by the site operator, those third-party providers may use cookies under their own privacy policies.</p>
          </section>
          <section className="space-y-3 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">5. Contact</h2>
            <p>Questions about this policy? Email <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-indigo-700 hover:underline">{CONTACT_EMAIL}</a> or visit <Link href="/contact" className="font-semibold text-indigo-700 hover:underline">Contact Us</Link>.</p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}