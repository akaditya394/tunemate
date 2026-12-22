import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { loadAuthors } from "@/lib/community/server";
import { isUuid } from "@tunemate/core/validate";
import { OG as C, brandFonts, clip, ogCover } from "@/lib/og";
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
  const { data: turns } = await supabase.from("corpse_turns").select("position, user_id, title, artist, art_url, connection").eq("game_id", id).order("position");
  if (!turns?.length) return new Response("Not found", { status: 404 });

  const authors = await loadAuthors(user.id, turns.map((t) => t.user_id ?? ""));
  const names = [...new Set(turns.map((t) => (t.user_id ? authors.get(t.user_id)?.display_name : null)).filter(Boolean))] as string[];
  const theme = game.theme ? clip(game.theme, 60) : "A blind chain";
  const covers = await Promise.all(turns.map((t) => ogCover(t.art_url)));
  const rows = turns.map((t, i) => ({ n: String(t.position + 1), art: covers[i], title: clip(t.title, 38), artist: clip(t.artist, 34), link: t.position ? connectionLabel(t.connection) : "Opener" }));
  const byline = clip(names.join(", "), 90);

  const blind = `${rows.length} songs, picked blind by ${names.length}`;
  const fonts = await brandFonts(["TuneMate Exquisite corpse One song at a time 0123456789", theme, blind, byline, ...rows.flatMap((r) => [r.title, r.artist, r.link])].join(" "));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.night, color: C.light, fontFamily: "Schibsted", fontWeight: 500, padding: 56 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 800 }}>
          <span style={{ letterSpacing: -1 }}>TuneMate</span>
          <span style={{ color: C.dim, fontSize: 28 }}>Exquisite corpse</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 34 }}>
          <span style={{ fontSize: 28, color: C.dim }}>{blind}</span>
          <span style={{ fontWeight: 800, fontSize: theme.length > 30 ? 60 : 84, lineHeight: 1, letterSpacing: -3, marginTop: 8 }}>{theme}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 24, flex: 1 }}>
          {rows.map((r) => (
            <div key={r.n} style={{ display: "flex", alignItems: "center", padding: "7px 0" }}>
              {r.art ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.art} alt="" width={76} height={76} style={{ borderRadius: 6, objectFit: "cover" }} />
              ) : (
                <span style={{ display: "flex", width: 76, height: 76, borderRadius: 6, alignItems: "center", justifyContent: "center", background: C.track, fontWeight: 800, fontSize: 28 }}>{r.n}</span>
              )}
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 22, flex: 1 }}>
                <span style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{r.title}</span>
                <span style={{ fontSize: 23, color: C.dim }}>{r.artist}</span>
              </div>
              <span style={{ fontSize: 20, color: C.dim }}>{r.link}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 23, color: C.dim, marginTop: 14 }}>
          <span style={{ color: C.light }}>{byline}</span>
          <span>One song at a time</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts, headers: { "Cache-Control": "private, no-store" } },
  );
}
