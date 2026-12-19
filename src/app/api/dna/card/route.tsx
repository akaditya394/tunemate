import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { OG as C, brandFonts, clip } from "@/lib/og";
import type { TasteProfile } from "@tunemate/core/taste/profile";

/**
 * The signed-in user's Musical DNA as a 1080×1350 PNG (story/feed friendly).
 * Built from public_profile, i.e. only playlists they haven't hidden, because the point is to share it.
 */
export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Sign in first", { status: 401 });

  const [{ data: tp }, { data: me }] = await Promise.all([
    supabase.from("taste_profiles").select("public_profile").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  const p = tp?.public_profile as TasteProfile | undefined;
  if (!p || p.version !== 2 || !p.trackCount) return new Response("No shareable playlists yet", { status: 404 });

  const name = clip(me?.display_name ?? "A TuneMate listener", 40);
  const artists = p.topArtists.slice(0, 3).map((a) => clip(a.name, 24));
  const families = p.topFamilies.slice(0, 3).map((g) => g.name);
  const decade = [...p.decadeSpread].sort((a, b) => b.share - a.share)[0]?.decade ?? null;
  const dials: [string, number | null][] = [
    ["Diversity", p.dna.diversity],
    ["Exploration", p.dna.exploration],
    ["Nostalgia", p.dna.nostalgia],
    ["Niche", p.dna.niche],
  ];
  const foot = `From ${p.playlistCount} ${p.playlistCount === 1 ? "playlist" : "playlists"} · ${p.trackCount} songs`;
  const tag = "Find your people through music";
  const fonts = await brandFonts(
    ["TuneMate My musical DNA is Top artists Genres Era 0123456789—%", name, p.personality.name, p.personality.reason, foot, tag, decade ?? "", ...artists, ...families, ...families.map((g) => g.toUpperCase()), ...dials.map((d) => d[0])].join(" "),
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.night, color: C.light, fontFamily: "Familjen", fontWeight: 500, padding: 56 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
          <span style={{ letterSpacing: -1 }}>TuneMate</span>
          <span style={{ color: C.dim, fontSize: 28 }}>My musical DNA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 36, background: C.yellow, color: C.ink, borderRadius: 40, padding: "44px 48px 48px" }}>
          <span style={{ fontSize: 30 }}>{name} is</span>
          <span style={{ marginTop: 10, fontWeight: 700, fontSize: p.personality.name.length > 22 ? 100 : 124, lineHeight: 0.95, letterSpacing: -4 }}>{p.personality.name}</span>
          <span style={{ marginTop: 24, fontSize: 34, lineHeight: 1.25 }}>{p.personality.reason}</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", marginTop: 44, rowGap: 36 }}>
          {dials.map(([label, value]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", width: 462 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <span style={{ fontSize: 30 }}>{label}</span>
                <span style={{ fontSize: 56, fontWeight: 700, lineHeight: 1, letterSpacing: -2 }}>{value === null ? "—" : value}</span>
              </div>
              <div style={{ display: "flex", position: "relative", height: 46, marginTop: 10, justifyContent: "space-between", alignItems: "flex-end" }}>
                {Array.from({ length: 21 }, (_, i) => (
                  <div key={i} style={{ display: "flex", width: 4, height: 28, background: value !== null && i * 5 <= value ? C.light : "#4a463b" }} />
                ))}
                {value !== null && <div style={{ display: "flex", position: "absolute", left: (462 * value) / 100 - 4, top: 0, width: 8, height: 46, borderRadius: 4, background: C.coral }} />}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", marginTop: 48, gap: 40, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1.3 }}>
            <span style={{ fontSize: 26, color: C.dim }}>Top artists</span>
            {artists.map((a) => (
              <span key={a} style={{ fontSize: 50, fontWeight: 700, letterSpacing: -1.5, marginTop: 10 }}>
                {a}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: 26, color: C.dim }}>Genres</span>
            {families.map((g) => (
              <span key={g} style={{ fontSize: 34, fontWeight: 700, marginTop: 12, textTransform: "capitalize" }}>
                {g}
              </span>
            ))}
          </div>
          {decade && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 26, color: C.dim }}>Era</span>
              <span style={{ fontSize: 42, fontWeight: 700, marginTop: 10, color: C.coral }}>{decade}</span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: C.dim }}>
          <span>{foot}</span>
          <span>{tag}</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts, headers: { "Cache-Control": "private, no-store" } },
  );
}
