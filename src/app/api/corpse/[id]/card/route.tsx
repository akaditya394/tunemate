import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { loadAuthors } from "@/lib/community/server";
import { isUuid } from "@tunemate/core/validate";
import { OG as C, clip, googleFont } from "@/lib/og";
import { connectionLabel } from "@tunemate/core/corpse/shared";

/**
 * A finished Exquisite Corpse as a 1080×1350 PNG. Read with the viewer's own session, so RLS
 * decides: only games they can see, and only once the chain is revealed.
 */
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Sign in first", { status: 401 });

  const { data: game } = await supabase.from("corpse_games").select("theme, status, mode").eq("id", id).maybeSingle();
  if (!game || game.status !== "complete") return new Response("Not revealed yet", { status: 404 });
  const { data: turns } = await supabase.from("corpse_turns").select("position, user_id, title, artist, connection").eq("game_id", id).order("position");
  if (!turns?.length) return new Response("Not found", { status: 404 });

  const authors = await loadAuthors(user.id, turns.map((t) => t.user_id ?? ""));
  const names = [...new Set(turns.map((t) => (t.user_id ? authors.get(t.user_id)?.display_name : null)).filter(Boolean))] as string[];
  const theme = game.theme ? clip(game.theme, 60) : "A blind chain";
  const rows = turns.map((t) => ({ n: String(t.position + 1).padStart(2, "0"), title: clip(t.title, 38), artist: clip(t.artist, 34), link: t.position ? connectionLabel(t.connection) : "Opener" }));
  const byline = clip(names.join(" · "), 90);

  const all = ["TUNEMATE EXQUISITE CORPSE 0123456789", theme.toUpperCase(), ...rows.map((r) => r.title.toUpperCase())].join(" ");
  const [anton, plex, plexBold] = await Promise.all([
    googleFont("Anton", 400, all),
    googleFont("IBM Plex Sans", 400, `${rows.map((r) => `${r.artist} ${r.link}`).join(" ")} ${byline} songs picked blind by tunemate · one song at a time 0123456789`),
    googleFont("IBM Plex Sans", 700, `${byline} SONGS · PICKED BLIND BY 0123456789`),
  ]);
  const fonts = [
    anton && { name: "Anton", data: anton, weight: 400 as const, style: "normal" as const },
    plex && { name: "Plex", data: plex, weight: 400 as const, style: "normal" as const },
    plexBold && { name: "Plex", data: plexBold, weight: 700 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" }[];
  const display = anton ? "Anton" : "sans-serif";
  const body = plex ? "Plex" : "sans-serif";
  const inks = [C.red, C.blue, C.green, C.pink, C.yellow];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.paper, color: C.ink, fontFamily: body, padding: 56 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: display, fontSize: 34, letterSpacing: 2 }}>
          <span>TUNEMATE</span>
          <span style={{ background: C.ink, color: C.paperLight, padding: "6px 16px" }}>EXQUISITE CORPSE</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 34, background: C.green, color: C.paperLight, border: `4px solid ${C.ink}`, padding: "30px 40px" }}>
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4 }}>{rows.length} SONGS · PICKED BLIND BY {names.length}</span>
          <span style={{ fontFamily: display, fontSize: theme.length > 30 ? 64 : 88, lineHeight: 1, marginTop: 10 }}>{theme.toUpperCase()}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 26, flex: 1 }}>
          {rows.map((r, i) => (
            <div key={r.n} style={{ display: "flex", alignItems: "center", borderBottom: `2px dashed ${C.ink}`, padding: "11px 0" }}>
              <span
                style={{ display: "flex", width: 64, height: 52, alignItems: "center", justifyContent: "center", background: inks[i % inks.length], border: `3px solid ${C.ink}`, fontFamily: display, fontSize: 28, color: i % inks.length === 4 ? C.ink : C.paperLight }}
              >
                {r.n}
              </span>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 22, flex: 1 }}>
                <span style={{ fontFamily: display, fontSize: 32, lineHeight: 1.05 }}>{r.title.toUpperCase()}</span>
                <span style={{ fontSize: 22, color: C.soft }}>{r.artist}</span>
              </div>
              <span style={{ fontSize: 18, color: C.muted, letterSpacing: 1 }}>{r.link}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: C.muted, borderTop: `4px solid ${C.ink}`, paddingTop: 16, marginTop: 18 }}>
          <span style={{ fontWeight: 700, color: C.ink }}>{byline}</span>
          <span>tunemate · one song at a time</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts, headers: { "Cache-Control": "private, no-store" } },
  );
}
