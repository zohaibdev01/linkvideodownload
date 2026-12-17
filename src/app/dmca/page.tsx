import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "DMCA & Copyright Policy",
  description: "Copyright and DMCA notice for DownloadLink.com.",
  alternates: { canonical: "/dmca" },
};

export default function DmcaPage() {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-800">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-10 sm:px-6">
        <a href="/#downloader" className="inline-block text-sm font-semibold text-indigo-600 hover:underline">
          ← Back to Downloader
        </a>
        <h1 className="text-3xl font-bold text-slate-900">DMCA &amp; Copyright Notice</h1>
        <p className="text-xs text-slate-500">Last updated: December 2026</p>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
          <p>
            DownloadLink.com respects intellectual property rights and does not host or archive media files on its own servers. Streams are fetched on demand from public URLs requested by users.
          </p>
          <p>
            Users are responsible for complying with applicable copyright laws and platform terms when downloading or sharing media.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
