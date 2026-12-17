import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "support@linkvideodownload.com";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the linkvideodownload team for support, feedback, bug reports, or copyright inquiries.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact Us | linkvideodownload", description: "Contact linkvideodownload for technical support, feature suggestions, or policy inquiries.", url: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-indigo-50/60 via-white to-emerald-50/30 text-slate-900">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <article className="space-y-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <header className="space-y-2 border-b border-slate-100 pb-4">
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Support &amp; Inquiries</span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Contact Us</h1>
            <p className="text-sm text-slate-500">Have a question, bug report, or copyright inquiry? Reach out to our team below.</p>
          </header>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <h2 className="text-sm font-bold text-slate-900">General Support</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">For broken links, feature requests, or technical feedback:</p>
              <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 inline-block break-all text-sm font-semibold text-indigo-700 hover:underline">{CONTACT_EMAIL}</a>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <h2 className="text-sm font-bold text-slate-900">Copyright / DMCA</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">Please review our DMCA page before submitting a notice:</p>
              <Link href="/dmca" className="mt-2 inline-block text-sm font-semibold text-emerald-700 hover:underline">View DMCA Policy &rarr;</Link>
            </div>
          </div>
          <section className="space-y-3 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">When Reporting an Issue</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>The platform name (YouTube, TikTok, Instagram, etc.).</li>
              <li>The public link you tried to fetch.</li>
              <li>The exact error message shown on screen.</li>
              <li>Your device type and browser.</li>
            </ul>
            <p className="text-xs text-slate-500">We aim to respond to legitimate inquiries within 2–3 business days.</p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}