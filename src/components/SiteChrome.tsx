"use client";

import React, { useState } from "react";
import Link from "next/link";

function BrandLogo() {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-emerald-500 shadow-sm shadow-indigo-500/25">
      <svg viewBox="0 0 64 64" className="h-5 w-5" fill="none" aria-hidden="true">
        <path d="M32 14v22" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
        <path d="M21 27.5 32 38.5l11-11" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17 44c0 3 2.5 5.5 5.5 5.5h19c3 0 5.5-2.5 5.5-5.5" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const NAV_LINKS = [
  { href: "/#downloader", label: "Downloader" },
  { href: "/#how-to-download", label: "How to Use" },
  { href: "/#faq", label: "FAQ" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header id="top" className="sticky top-0 z-30 border-b border-indigo-100/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/#top"
          className="flex min-w-0 items-center gap-2.5 text-base font-extrabold tracking-tight text-indigo-950 sm:text-lg"
          onClick={() => setMenuOpen(false)}
        >
          <BrandLogo />
          <span className="truncate">
            linkvideo<span className="text-indigo-600">download</span>
          </span>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex">
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-indigo-600">
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 md:hidden"
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile Navigation" className="border-t border-indigo-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-indigo-100 bg-white text-slate-600">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-3">
            <Link href="/#top" className="inline-flex items-center gap-2.5 text-base font-extrabold tracking-tight text-indigo-950">
              <BrandLogo />
              <span>linkvideo<span className="text-indigo-600">download</span></span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-slate-500">
              Fast, mobile-friendly online video and audio downloader for public links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter).
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Quick Links</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium sm:grid-cols-1">
              <li><Link href="/#downloader" className="transition hover:text-indigo-600">Video Downloader</Link></li>
              <li><Link href="/#how-to-download" className="transition hover:text-indigo-600">How to Use</Link></li>
              <li><Link href="/#faq" className="transition hover:text-indigo-600">FAQ</Link></li>
              <li><Link href="/about" className="transition hover:text-indigo-600">About Us</Link></li>
              <li><Link href="/contact" className="transition hover:text-indigo-600">Contact Us</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Legal &amp; Policies</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium sm:grid-cols-1">
              <li><Link href="/privacy" className="transition hover:text-indigo-600">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition hover:text-indigo-600">Terms and Conditions</Link></li>
              <li><Link href="/disclaimer" className="transition hover:text-indigo-600">Disclaimer</Link></li>
              <li><Link href="/dmca" className="transition hover:text-indigo-600">DMCA</Link></li>
              <li><a href="/sitemap.xml" className="transition hover:text-indigo-600">Sitemap</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>&copy; {year} linkvideodownload. All rights reserved.</p>
          <p>Public media only. Please respect creator copyrights and platform terms.</p>
        </div>
      </div>
    </footer>
  );
}