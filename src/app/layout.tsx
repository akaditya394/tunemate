import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { PlayerDock } from "@/components/PlayerDock";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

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
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: dark, so the covers do the lighting, unless the person has picked
 * the light theme.
 */
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('tm-theme');var set=function(d){document.documentElement.classList.toggle('dark',d)};set(s!=='light');}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the theme script adds the "dark" class before React hydrates.
    <html lang="en" suppressHydrationWarning className={sans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans">
        {children}
        <PlayerDock />
      </body>
    </html>
  );
}
