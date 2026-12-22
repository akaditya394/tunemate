import { ImageResponse } from "next/og";
import { getFrontSongs } from "@/server/services/frontpage";
import { OG, brandFonts, ogCover } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "TuneMate: find your people through music";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares a TuneMate link: covers of songs people here have in common. */
export default async function OpenGraphImage() {
  const headline = "Find the people who listen like you.";
  const sub = "Share your playlists. Meet people on your wavelength.";
  const fonts = await brandFonts(`TuneMate ${headline} ${sub}`);
  const covers = (await Promise.all((await getFrontSongs()).slice(0, 6).map((s) => ogCover(s.art)))).filter((c): c is string => !!c);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: OG.night, color: OG.light, fontFamily: "Schibsted", fontWeight: 500, paddingTop: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "0 72px" }}>
          <span style={{ fontSize: 38, fontWeight: 800, letterSpacing: -1 }}>TuneMate</span>
          <span style={{ marginTop: 34, width: 860, fontSize: 84, fontWeight: 800, lineHeight: 1, letterSpacing: -3 }}>{headline}</span>
          <span style={{ marginTop: 20, fontSize: 30, color: OG.dim }}>{sub}</span>
        </div>
        <div style={{ display: "flex", height: 200, overflow: "hidden" }}>
          {covers.map((c, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={c} alt="" width={200} height={200} style={{ objectFit: "cover" }} />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
