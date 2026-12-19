import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const sans = Familjen_Grotesk({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-sans", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#faf4e6" },
    { media: "(prefers-color-scheme: dark)", color: "#12110e" },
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
    <html lang="en" suppressHydrationWarning className={sans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
