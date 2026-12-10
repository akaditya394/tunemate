/**
 * Re-import every playlist from its platform (fresh tracks + per-song genres), then
 * recompute all profiles and matches. Uses API quota: ~1 YouTube unit per 50 tracks.
 * Usage: npm run refetch
 */
import "./env";
import { createAdminClient } from "@/lib/supabase/admin";
import { importAccountPlaylist, importPlaylistFromUrl } from "@/lib/music/ingest";
import { recomputeAll } from "@/lib/matching";

(async () => {
  const db = createAdminClient();
  const { data, error } = await db.from("playlists").select("id, user_id, url, platform, external_id, source, title").neq("platform", "demo");
  if (error) throw error;
  let ok = 0;
  let failed = 0;
  for (const p of data ?? []) {
    try {
      if (p.source === "account" && p.platform === "youtube") await importAccountPlaylist(p.user_id, p.platform, p.external_id);
      else await importPlaylistFromUrl(p.user_id, p.url);
      ok++;
    } catch (e) {
      failed++;
      console.log(`  could not refetch ${p.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`Refetched ${ok} playlists (${failed} failed).`);
  const r = await recomputeAll();
  console.log(`Recomputed matches for ${r.users} users (${r.pairs} pairs).`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
