import { json, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { listAccountPlaylists } from "@/server/services/music";
import { MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import type { AccountPlaylists } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";

/** The member's own YouTube playlists, marked when already in the crate, plus how many more fit. */
export const GET = route(async (ctx) => {
  const r = await listAccountPlaylists(ctx, "youtube");
  if (!r.ok) throw new ServiceError(r.error, r.reconnect ? 409 : 400, r.reconnect ? "reconnect" : "rejected");
  const { count } = await ctx.supabase.from("playlists").select("id", { count: "exact", head: true }).eq("user_id", ctx.user.id);
  return json<AccountPlaylists>({ playlists: r.data ?? [], room: Math.max(0, MAX_PLAYLISTS - (count ?? 0)) });
});
