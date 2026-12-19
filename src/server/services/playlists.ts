/**
 * The crate: a member's playlists. One implementation for the web page, its server actions and
 * /api/v1/playlists.
 */
import { overLimit } from "../rate-limit";
import { importAccountPlaylist, importPlaylistFromUrl, importSongList } from "@/lib/music/ingest";
import { accountStatuses } from "@/lib/music/accounts";
import { hasSpotifyLink } from "@/lib/spotify/tokens";
import { recomputeForUser } from "@/lib/matching";
import { ProviderError } from "@tunemate/core/music/types";
import { isUuid } from "@tunemate/core/validate";
import { checkSongList, parseSongList } from "@tunemate/core/music/song-list";
import { checkPlaylistPaste, extractPlaylistLinks, MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import type { AddPlaylistsResult, AddSongListInput, AddSongListResult, Crate, PlaylistSummary } from "@tunemate/core/api/v1";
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

export async function addSongList({ supabase, user }: Ctx, input: AddSongListInput): Promise<AddSongListResult> {
  const problem = checkSongList(input.songs);
  if (problem) throw new ServiceError(problem);
  const slow = await overLimit(user.id, "import");
  if (slow) throw new ServiceError(slow, 429, "rate_limited");
  const { count } = await supabase.from("playlists").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= MAX_PLAYLISTS) throw new ServiceError(`You can have up to ${MAX_PLAYLISTS} playlists.`);
  const result = await importSongList(user.id, (input.title ?? "").trim().slice(0, 80) || "My favourites", parseSongList(input.songs).songs);
  await recomputeForUser(user.id);
  return result;
}

/** Look a typed list up again, for songs that weren't recognised the first time. */
async function refreshSongList({ supabase, user }: Ctx, playlistId: string, title: string, listId: string) {
  const { data, error } = await supabase
    .from("playlist_tracks")
    .select("position, tracks(name, track_artists(position, artists(name)))")
    .eq("playlist_id", playlistId)
    .order("position")
    .returns<{ tracks: { name: string; track_artists: { position: number; artists: { name: string } | null }[] } | null }[]>();
  if (error) throw new ServiceError("Couldn't refresh the list.", 500, "server_error");
  const songs = data.flatMap(({ tracks: t }) => {
    const artist = t && [...t.track_artists].sort((a, b) => a.position - b.position)[0]?.artists?.name;
    return t && artist ? [{ title: t.name, artist }] : [];
  });
  if (songs.length) await importSongList(user.id, title, songs, listId);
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

export async function refreshPlaylist(ctx: Ctx, playlistId: string): Promise<void> {
  const { supabase, user } = ctx;
  const slow = await overLimit(user.id, "import");
  if (slow) throw new ServiceError(slow, 429, "rate_limited");
  checkId(playlistId);
  const { data } = await supabase.from("playlists").select("url, title, platform, external_id, source").eq("id", playlistId).eq("user_id", user.id).maybeSingle();
  if (!data) throw new ServiceError("That playlist doesn't exist.", 404, "not_found");
  if (data.platform === "demo") return;
  if (data.platform === "manual") {
    await refreshSongList(ctx, playlistId, data.title, data.external_id);
  } else if (data.source === "account" && data.platform === "youtube") {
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
