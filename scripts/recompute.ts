/**
 * Recompute every taste profile and match (after a deploy that changes scoring, or nightly
 * so IDF weights stay fresh). Also backfills tracks.canonical_key for tracks imported
 * before cross-platform matching existed. Usage: npm run recompute
 */
import "./env";
import { createAdminClient } from "@/lib/supabase/admin";
import { recomputeAll } from "@/lib/matching";
import { canonicalTrackKey } from "@tunemate/core/music/normalize";

async function backfillCanonicalKeys() {
  const db = createAdminClient();
  let fixed = 0;
  for (;;) {
    const { data, error } = await db
      .from("tracks")
      .select("id, name, track_artists(position, artists(name))")
      .is("canonical_key", null)
      .limit(500)
      .returns<{ id: string; name: string; track_artists: { position: number; artists: { name: string } | null }[] | null }[]>();
    if (error) throw error;
    if (!data?.length) break;
    for (const t of data) {
      const main = [...(t.track_artists ?? [])].sort((a, b) => a.position - b.position)[0]?.artists?.name;
      // Tracks with no artist get a title-only key so the loop always makes progress.
      const key = canonicalTrackKey(t.name, main ?? "");
      const { error: upErr } = await db.from("tracks").update({ canonical_key: key }).eq("id", t.id);
      if (upErr) throw upErr;
      fixed++;
    }
  }
  return fixed;
}

(async () => {
  const fixed = await backfillCanonicalKeys();
  if (fixed) console.log(`Backfilled canonical keys for ${fixed} tracks.`);
  const r = await recomputeAll();
  console.log(`Recomputed matches for ${r.users} users (${r.pairs} pairs).`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
