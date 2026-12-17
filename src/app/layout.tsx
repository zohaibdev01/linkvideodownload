import type { Metadata, Viewport } from "next";
import React from "react";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://linkvideodownload.com";

const ADSTERRA_SCRIPT_SRC =
  process.env.NEXT_PUBLIC_ADSTERRA_SCRIPT_SRC?.trim() || "";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "linkvideodownload — Fast Free Online Video Downloader (HD MP4 & MP3)",
    template: "%s | linkvideodownload",
  },
  description:
    "Download public videos & audio online in HD MP4 or MP3 fast with linkvideodownload. Works with YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn & X (Twitter) with live MB progress.",
  keywords: [
    "linkvideodownload",
    "online video downloader",
    "free video downloader",
    "fast video downloader",
    "download video from link",
    "social media video downloader",
    "YouTube video downloader",
    "YouTube to MP4",
    "YouTube to MP3",
    "TikTok video downloader",
    "Instagram Reels downloader",
    "Facebook video downloader",
    "Snapchat video downloader",
    "Twitch clip downloader",
    "LinkedIn video downloader", "X video downloader", "Twitter video downloader", "download X videos",
  ],
  applicationName: "linkvideodownload",
  authors: [{ name: "linkvideodownload", url: SITE_URL }],
  creator: "linkvideodownload",
  publisher: "linkvideodownload",
  category: "utilities",
  referrer: "origin-when-cross-origin",
  formatDetection: { email: false, address: false, telephone: false },
  alternates: { canonical: "/" },
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/logo.svg" }],
  },
  manifest: "/site.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "linkvideodownload",
    title: "linkvideodownload — Fast Free Online Video & Audio Downloader",
    description:
      "Paste a public link from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, or LinkedIn. Download HD MP4 or MP3 fast with live MB progress tracking.",
  },
  twitter: {
    card: "summary_large_image",
    title: "linkvideodownload — Fast Free Online Video Downloader",
    description:
      "Fast, mobile-friendly HD MP4 & MP3 video downloader with live MB progress bar.",
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "linkvideodownload",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.svg`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "linkvideodownload",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/?url={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "linkvideodownload",
      url: SITE_URL,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Fast cached video metadata fetching",
        "8x concurrent fragment downloads",
        "HD MP4 video and audio-only downloads",
        "Live MB download progress bar, ETA, and MB/s speed",
        "Fully mobile-responsive interface",
        "Zero persistent server disk storage",
      ],
    },
    {
      "@type": "HowTo",
      name: "How to Download Videos Online with linkvideodownload",
      description:
        "Save any public video or audio from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, or LinkedIn in 3 quick steps.",
      totalTime: "PT1M",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Paste Public Video Link",
          text: "Copy a public video URL from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, or LinkedIn and paste it into the downloader box.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Select Video or Audio Quality",
          text: "Click Fetch Video and pick your preferred HD MP4 resolution or audio-only MP3/M4A quality inside the popup.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Track Live MB Progress and Save",
          text: "Click Download to watch the live green progress bar, MB downloaded, and speed in MB/s as the file saves directly to your device.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Which platforms does linkvideodownload support?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "linkvideodownload supports public video links from YouTube, TikTok, Instagram, Facebook, Snapchat, Twitch, LinkedIn, and X (Twitter).",
          },
        },
        {
          "@type": "Question",
          name: "Does linkvideodownload save videos on its server?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Downloaded media streams directly to your browser and temporary processing files are deleted immediately after transfer completes.",
          },
        },
        {
          "@type": "Question",
          name: "Can I download audio only (MP3)?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Select any audio-only option inside the quality popup to download audio directly.",
          },
        },
        {
          "@type": "Question",
          name: "Why do private or login-only videos fail?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "linkvideodownload only accesses publicly reachable media URLs and cannot bypass private accounts, login walls, or DRM protection.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://i.ytimg.com" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans antialiased selection:bg-indigo-600 selection:text-white">
        {children}
        {ADSTERRA_SCRIPT_SRC ? (
          <Script src={ADSTERRA_SCRIPT_SRC} strategy="afterInteractive" />
        ) : null}
      </body>
    </html>
  );
}