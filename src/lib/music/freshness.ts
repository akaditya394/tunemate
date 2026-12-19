/**
 * YouTube's storage rule: data read through its API is refreshed or deleted within 30 days
 * (Developer Policies III.E.4). A daily job (src/app/api/cron/music-data) re-reads playlists from day 20, which
 * leaves days of retries, and clears what YouTube no longer lets us read on day 29.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { recomputeForUser } from "@/lib/matching";
import { ProviderError } from "@tunemate/core/music/types";
import { importAccountPlaylist, importPlaylistFromUrl } from "./ingest";

const DAY = 86_400_000;
export const REFRESH_AFTER_DAYS = 20;
/** A day early, because the job runs once a day. */
export const CLEAR_AFTER_DAYS = 29;

/** What to do with a playlist that couldn't be re-read. Our own faults never cost a member their playlist. */
export function afterFailedRefresh(fetchedAt: string, error: unknown, now = Date.now()): "retry" | "clear" {
  if (!(error instanceof ProviderError) || error.code === "NOT_CONFIGURED") return "retry";
  return now - Date.parse(fetchedAt) >= CLEAR_AFTER_DAYS * DAY ? "clear" : "retry";
}

export async function keepYouTubeDataFresh(budgetMs = 35_000) {
  const db = createAdminClient();
  const started = Date.now();
  const { data, error } = await db
    .from("playlists")
    .select("id, user_id, url, external_id, source, fetched_at")
    .eq("platform", "youtube")
    .gt("track_count", 0) // cleared ones wait for their owner to press Refresh
    .lt("fetched_at", new Date(started - REFRESH_AFTER_DAYS * DAY).toISOString())
    .order("fetched_at")
    .limit(200);
  if (error) throw error;

  const result = { due: data.length, refreshed: 0, cleared: 0, failed: 0 };
  const changed = new Set<string>();
  for (const p of data) {
    if (Date.now() - started > budgetMs) break;
    try {
      if (p.source === "account") await importAccountPlaylist(p.user_id, "youtube", p.external_id);
      else await importPlaylistFromUrl(p.user_id, p.url);
      result.refreshed++;
      changed.add(p.user_id);
    } catch (e) {
      if (afterFailedRefresh(p.fetched_at, e) === "clear") {
        await clearPlaylist(p.id);
        result.cleared++;
        changed.add(p.user_id);
      } else {
        result.failed++;
        console.error(`could not refresh playlist ${p.id}`, e);
      }
    }
  }
  for (const userId of changed) await recomputeForUser(userId);

  // Connections Google ended a month ago: drop what's left of them.
  const { error: accountError } = await db.from("music_accounts").delete().eq("status", "expired").lt("updated_at", new Date(started - CLEAR_AFTER_DAYS * DAY).toISOString());
  if (accountError) throw accountError;
  const { data: unused, error: purgeError } = await db.rpc("purge_unused_music");
  if (purgeError) throw purgeError;
  return { ...result, unusedTracksRemoved: (unused as number) ?? 0 };
}

/** Removes everything YouTube told us about a playlist, keeping only its link so the owner can refresh it back. */
async function clearPlaylist(id: string) {
  const db = createAdminClient();
  const { error } = await db.from("playlist_tracks").delete().eq("playlist_id", id);
  if (error) throw error;
  const { error: upErr } = await db
    .from("playlists")
    .update({
      title: "Playlist to refresh",
      description: "YouTube stopped sharing this playlist. Make it public or reconnect YouTube, then refresh it.",
      cover_url: null,
      owner_name: null,
      track_count: 0,
    })
    .eq("id", id);
  if (upErr) throw upErr;
}
