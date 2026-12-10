import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import type { TasteProfile } from "@tunemate/core/taste/profile";

/**
 * The signed-in user's Musical DNA as a 1080×1350 PNG (story/feed friendly).
 * Built from public_profile, i.e. only playlists they haven't hidden, because the point is to share it.
 */
export const runtime = "nodejs";

const C = {
  paper: "#f2ece0",
  paperLight: "#faf6ee",
  ink: "#1b1915",
  soft: "#3a362f",
  muted: "#6f675b",
  red: "#e5432d",
  blue: "#2b44c9",
  yellow: "#f5d547",
  green: "#2f8f5b",
  pink: "#f08fb0",
};

async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
      { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1)" }, next: { revalidate: 86400 } },
    ).then((r) => r.text());
    const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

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

  const name = (me?.display_name ?? "A Tunemate listener").slice(0, 40);
  const artists = p.topArtists.slice(0, 3).map((a) => a.name);
  const families = p.topFamilies.slice(0, 3).map((f) => f.name);
  const decade = [...p.decadeSpread].sort((a, b) => b.share - a.share)[0]?.decade ?? null;
  const meters: [string, number | null, string][] = [
    ["Diversity", p.dna.diversity, C.blue],
    ["Exploration", p.dna.exploration, C.green],
    ["Nostalgia", p.dna.nostalgia, C.pink],
    ["Niche", p.dna.niche, C.red],
  ];

  const allText = [
    "YOUR MUSICAL DNA TUNEMATE",
    p.personality.name.toUpperCase(),
    ...meters.map((m) => m[0].toUpperCase()),
    "0123456789—%",
    ...families.map((f) => f.toUpperCase()),
    decade ?? "",
  ].join(" ");
  const [anton, plex, plexBold, serif] = await Promise.all([
    googleFont("Anton", 400, allText),
    googleFont("IBM Plex Sans", 400, `${name} ${artists.join(" ")} ${p.personality.reason} TOP ARTISTS GENRES ERA tunemate From playlists songs find people who hear what you 0123456789·`),
    googleFont("IBM Plex Sans", 700, `${name} ${artists.join(" ")} TOP ARTISTS GENRES ERA`),
    googleFont("Newsreader", 400, p.personality.reason),
  ]);
  const fonts = [
    anton && { name: "Anton", data: anton, weight: 400 as const, style: "normal" as const },
    plex && { name: "Plex", data: plex, weight: 400 as const, style: "normal" as const },
    plexBold && { name: "Plex", data: plexBold, weight: 700 as const, style: "normal" as const },
    serif && { name: "Serif", data: serif, weight: 400 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" }[];
  const display = anton ? "Anton" : "sans-serif";
  const body = plex ? "Plex" : "sans-serif";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, color: C.ink, fontFamily: body, padding: 56 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: display, fontSize: 34, letterSpacing: 2 }}>
          <span>TUNEMATE</span>
          <span style={{ background: C.ink, color: C.paperLight, padding: "6px 16px" }}>YOUR MUSICAL DNA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 40, background: C.yellow, border: `4px solid ${C.ink}`, padding: "44px 48px" }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 4, color: C.soft }}>{name.toUpperCase()} IS</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 14, fontFamily: display, fontSize: p.personality.name.length > 22 ? 88 : 112, lineHeight: 0.95 }}>
            <span style={{ marginRight: 24, transform: "rotate(-6deg)" }}>{p.personality.emoji}</span>
            <span>{p.personality.name.toUpperCase()}</span>
          </div>
          <div style={{ display: "flex", marginTop: 22, fontFamily: serif ? "Serif" : body, fontStyle: "italic", fontSize: 36, lineHeight: 1.25, color: C.soft }}>
            {p.personality.reason}
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 40, gap: 28 }}>
          {meters.map(([label, value, color]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", width: 470 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontFamily: display }}>
                <span style={{ fontSize: 30, letterSpacing: 2 }}>{label.toUpperCase()}</span>
                <span style={{ fontSize: 52 }}>{value === null ? "—" : value}</span>
              </div>
              <div style={{ display: "flex", height: 26, marginTop: 6, border: `4px ${value === null ? "dashed" : "solid"} ${C.ink}`, background: C.paperLight }}>
                {value !== null && <div style={{ display: "flex", width: `${Math.max(value, 2)}%`, height: "100%", background: color, borderRight: `4px solid ${C.ink}` }} />}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", marginTop: 44, borderTop: `4px solid ${C.ink}`, paddingTop: 30, gap: 40, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1.3 }}>
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: C.muted }}>TOP ARTISTS</span>
            {artists.map((a, i) => (
              <span key={a} style={{ display: "flex", fontSize: 38, fontWeight: 700, marginTop: 10 }}>
                <span style={{ color: C.red, marginRight: 14, fontFamily: display }}>{String(i + 1).padStart(2, "0")}</span>
                {a.length > 24 ? `${a.slice(0, 23)}…` : a}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: C.muted }}>GENRES</span>
            {families.map((f) => (
              <span key={f} style={{ display: "flex", fontFamily: display, fontSize: 36, marginTop: 10 }}>
                {f.toUpperCase()}
              </span>
            ))}
            {decade && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: C.muted, marginTop: 24 }}>ERA</span>
                <span style={{ display: "flex", fontFamily: display, fontSize: 48, marginTop: 6, color: C.blue }}>{decade}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: C.muted, borderTop: `2px dashed ${C.ink}`, paddingTop: 18 }}>
          <span>From {p.playlistCount} playlists · {p.trackCount} songs</span>
          <span>tunemate · find people who hear what you hear</span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts,
      emoji: "twemoji",
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
