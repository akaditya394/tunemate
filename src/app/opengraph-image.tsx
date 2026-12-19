import { ImageResponse } from "next/og";
import { OG, brandFonts } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "TuneMate: find your people through music";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares a TuneMate link: the tuning dial from People, with its needle. */
export default async function OpenGraphImage() {
  const headline = "Find the people who listen like you.";
  const sub = "Share your playlists. Meet people on your wavelength.";
  const fonts = await brandFonts(`TuneMate ${headline} ${sub}`);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: OG.night, color: OG.light, fontFamily: "Familjen", fontWeight: 500, paddingTop: 60, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "0 72px" }}>
          <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>TuneMate</span>
          <span style={{ marginTop: 44, width: 940, fontSize: 108, fontWeight: 700, lineHeight: 0.95, letterSpacing: -5 }}>{headline}</span>
          <span style={{ marginTop: 28, fontSize: 32, color: OG.dim }}>{sub}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: 110 }}>
          {Array.from({ length: 81 }, (_, i) => (
            <div key={i} style={{ display: "flex", width: 4, height: i % 5 ? 34 : 64, background: i % 5 ? "#4a463b" : OG.light }} />
          ))}
        </div>
        <div style={{ display: "flex", position: "absolute", left: 886, bottom: 0, width: 10, height: 130, borderRadius: 5, background: OG.coral }} />
      </div>
    ),
    { ...size, fonts },
  );
}
