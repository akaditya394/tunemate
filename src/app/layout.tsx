import type { Metadata, Viewport } from "next";
import { Anton, Caveat, IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = IBM_Plex_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-mono", display: "swap" });
const serif = Newsreader({ style: ["normal", "italic"], subsets: ["latin"], variable: "--font-serif", display: "swap" });
const hand = Caveat({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-hand", display: "swap" });

const DESCRIPTION = "Share your playlists, see your taste profile and meet people who listen like you.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "TuneMate: find your people through music", template: "%s" },
  description: DESCRIPTION,
  applicationName: "TuneMate",
  openGraph: { type: "website", siteName: "TuneMate", title: "TuneMate: find your people through music", description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: "TuneMate: find your people through music", description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2ece0" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: applies the saved theme, or the system one when nothing is saved,
 * and keeps following the system until the person picks a theme themselves.
 */
const THEME_SCRIPT = `(function(){try{var m=window.matchMedia('(prefers-color-scheme: dark)');var s=localStorage.getItem('tm-theme');var set=function(d){document.documentElement.classList.toggle('dark',d)};set(s?s==='dark':m.matches);m.addEventListener('change',function(e){if(!localStorage.getItem('tm-theme'))set(e.matches)})}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the theme script adds the "dark" class before React hydrates.
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable} ${serif.variable} ${hand.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
