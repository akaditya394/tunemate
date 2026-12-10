import { ImageResponse } from "next/og";
import { OG, googleFont } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "TuneMate: find your people through music";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares a TuneMate link. */
export default async function OpenGraphImage() {
  const headline = "FIND THE PEOPLE WHO LISTEN LIKE YOU";
  const sub = "Share your playlists. Meet people on your wavelength.";
  const [font, sans] = await Promise.all([googleFont("Anton", 400, `TUNEMATE${headline}`), googleFont("IBM Plex Sans", 400, sub)]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#000", color: OG.paper, padding: 72, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 720 }}>
          <div style={{ fontSize: 40, color: OG.red, fontFamily: "Anton", letterSpacing: 2 }}>TUNEMATE</div>
          <div style={{ fontSize: 96, lineHeight: 1, fontFamily: "Anton" }}>{headline}</div>
          <div style={{ fontSize: 30, color: "#b9b2a6", fontFamily: "Plex" }}>{sub}</div>
        </div>
        <div style={{ position: "absolute", right: -80, top: 115, width: 400, height: 400, borderRadius: 400, background: "#141414", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 150, height: 150, borderRadius: 150, background: OG.red, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 18, height: 18, borderRadius: 18, background: OG.paper }} />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        ...(font ? [{ name: "Anton", data: font, weight: 400 as const, style: "normal" as const }] : []),
        ...(sans ? [{ name: "Plex", data: sans, weight: 400 as const, style: "normal" as const }] : []),
      ],
    },
  );
}
