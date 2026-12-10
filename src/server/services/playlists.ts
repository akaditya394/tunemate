/**
 * The crate: a member's playlists. One implementation for the web page, its server actions and
 * /api/v1/playlists.
 */
import { overLimit } from "../rate-limit";
import { importAccountPlaylist, importPlaylistFromUrl } from "@/lib/music/ingest";
import { accountStatuses } from "@/lib/music/accounts";
import { hasSpotifyLink } from "@/lib/spotify/tokens";
import { recomputeForUser } from "@/lib/matching";
import { ProviderError } from "@tunemate/core/music/types";
import { isUuid } from "@tunemate/core/validate";
import { checkPlaylistPaste, extractPlaylistLinks } from "@tunemate/core/api/rules";
import type { AddPlaylistsResult, Crate, PlaylistSummary } from "@tunemate/core/api/v1";
import { ServiceError, type Ctx } from "../context";

const SUMMARY_COLUMNS = "id, platform, title, cover_url, track_count, hidden, include_in_analysis, owner_name";

export async function getCrate({ supabase, user }: Ctx): Promise<Crate> {
  const [{ data: playlists }, spotifyLinked, accounts] = await Promise.all([
    supabase.from("playlists").select(SUMMARY_COLUMNS).eq("user_id", user.id).order("created_at", { ascending: false }).returns<PlaylistSummary[]>(),
    hasSpotifyLink(user.id).catch(() => false),
    accountStatuses(user.id),
  ]);
  return { playlists: playlists ?? [], spotifyLinked, accounts };
}

export async function addPlaylists({ supabase, user }: Ctx, raw: string): Promise<AddPlaylistsResult> {
  const slow = await overLimit(user.id, "import");
  if (slow) return { error: slow, results: [] };
  const { count } = await supabase.from("playlists").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  const problem = checkPlaylistPaste(raw, count ?? 0);
  if (problem) return { error: problem, results: [] };

  const results: AddPlaylistsResult["results"] = [];
  let needsSpotifyAuth = false;
  for (const url of extractPlaylistLinks(raw)) {
    try {
      const playlistId = await importPlaylistFromUrl(user.id, url);
      results.push({ url, ok: true, playlistId });
    } catch (e) {
      if (e instanceof ProviderError) {
        if (e.code === "NEEDS_USER_AUTH") needsSpotifyAuth = true;
        results.push({ url, ok: false, message: e.message });
      } else {
        console.error("playlist import failed", e);
        results.push({ url, ok: false, message: "Something went wrong importing this playlist. Try again." });
      }
    }
  }
  if (results.some((r) => r.ok)) await recomputeForUser(user.id);
  return { results, needsSpotifyAuth };
}

function checkId(playlistId: string) {
  if (!isUuid(playlistId)) throw new ServiceError("That playlist doesn't exist.", 404, "not_found");
}

export async function setPlaylistHidden({ supabase, user }: Ctx, playlistId: string, hidden: boolean): Promise<void> {
  checkId(playlistId);
  const { data, error } = await supabase.from("playlists").update({ hidden }).eq("id", playlistId).eq("user_id", user.id).select("id");
  if (error) throw new ServiceError("Couldn't update the playlist.", 500, "server_error");
  if (!data?.length) throw new ServiceError("That playlist doesn't exist.", 404, "not_found");
  await recomputeForUser(user.id);
}

export async function refreshPlaylist({ supabase, user }: Ctx, playlistId: string): Promise<void> {
  const slow = await overLimit(user.id, "import");
  if (slow) throw new ServiceError(slow, 429, "rate_limited");
  checkId(playlistId);
  const { data } = await supabase.from("playlists").select("url, platform, external_id, source").eq("id", playlistId).eq("user_id", user.id).maybeSingle();
  if (!data) throw new ServiceError("That playlist doesn't exist.", 404, "not_found");
  if (data.platform === "demo") return;
  if (data.source === "account" && data.platform === "youtube") {
    await importAccountPlaylist(user.id, data.platform, data.external_id);
  } else {
    await importPlaylistFromUrl(user.id, data.url);
  }
  await recomputeForUser(user.id);
}

export async function removePlaylist({ supabase, user }: Ctx, playlistId: string): Promise<void> {
  checkId(playlistId);
  const { error, count } = await supabase.from("playlists").delete({ count: "exact" }).eq("id", playlistId).eq("user_id", user.id);
  if (error) throw new ServiceError("Couldn't remove the playlist.", 500, "server_error");
  if (!count) throw new ServiceError("That playlist doesn't exist.", 404, "not_found");
  await recomputeForUser(user.id);
}
