/** bins: shared by the website's server actions and /api/v1. Moved from src/app/actions/bins.ts. */
import type { Ctx } from "../context";
import { createAdminClient } from "@/lib/supabase/admin";
import { binOwners } from "@/lib/bins/server";
import { loadAuthors } from "@/lib/community/server";
import { connectionState, loadConnectionMap } from "@tunemate/core/connections";
import type { Author } from "@tunemate/core/community/shared";
import type { ConnectionState } from "@/components/ConnectButton";

import type { BinMark } from "@tunemate/core/api/community";

export type { BinMark };
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const validKey = (k: unknown): k is string => typeof k === "string" && k.length > 2 && k.length <= 600;

/** Save / mark interesting / skip a song from the bins. Writes only the viewer's own history row. */
export async function markBinTrack(ctx: Ctx, trackKey: string, mark: BinMark, on: boolean): Promise<Result> {
  const { user } = ctx;
  if (!validKey(trackKey) || !["saved", "interesting", "skipped"].includes(mark)) return { ok: false, error: "That song isn't in the bins." };
  const admin = createAdminClient();
  const { data: song } = await admin.from("bin_tracks").select("title, artist, art_url, url").eq("track_key", trackKey).maybeSingle();
  const { data: existing } = await admin.from("bin_history").select("track_key").eq("user_id", user.id).eq("track_key", trackKey).maybeSingle();
  // Unmarking works on anything you kept; marking needs the song to be in the bins right now.
  if (!existing && !song) return { ok: false, error: "That song has left the bins." };
  const patch = { [mark]: Boolean(on), acted_at: new Date().toISOString(), ...(mark === "skipped" && on ? { saved: false, interesting: false } : {}) };
  const { error } = existing
    ? await admin.from("bin_history").update(patch).eq("user_id", user.id).eq("track_key", trackKey)
    : await admin.from("bin_history").insert({ user_id: user.id, track_key: trackKey, ...song!, ...patch });
  // No revalidatePath: the card updates itself, and re-rendering would reshuffle the bin under the cursor.
  if (error) return { ok: false, error: "Couldn't save that. Try again." };
  return { ok: true };
}

export interface BinOwner {
  author: Author;
  state: ConnectionState;
}

/**
 * "Who's got this?": records interest, then names the members who have the song, but only
 * those whose playlists are visible, who are discoverable, and with no block either way.
 */
export async function revealBinOwners(ctx: Ctx, trackKey: string): Promise<Result<{ owners: BinOwner[] }>> {
  const { supabase, user } = ctx;
  if (!validKey(trackKey)) return { ok: false, error: "That song isn't in the bins." };
  const admin = createAdminClient();
  const { data: song } = await admin.from("bin_tracks").select("title, artist, art_url, url").eq("track_key", trackKey).maybeSingle();
  if (!song) return { ok: false, error: "That song has left the bins." };
  await admin
    .from("bin_history")
    .upsert({ user_id: user.id, track_key: trackKey, ...song, connect_requested: true, acted_at: new Date().toISOString() }, { onConflict: "user_id,track_key" });

  const ids = await binOwners(user.id, trackKey);
  const [authors, conns] = await Promise.all([loadAuthors(user.id, ids), loadConnectionMap(supabase, user.id)]);
  const owners = ids
    .map((id) => authors.get(id))
    .filter((a): a is Author => Boolean(a?.linkable))
    .map((author) => ({ author, state: connectionState(conns.get(author.id), user.id) }));
  return { ok: true, owners };
}
