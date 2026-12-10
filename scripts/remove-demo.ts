/**
 * Deletes the seeded demo accounts (and, by cascade, their playlists, matches, connections and
 * messages), removes catalog rows only they used, then recomputes matches for real users.
 * Usage: npm run remove-demo
 */
import "./env";
import { createAdminClient } from "@/lib/supabase/admin";
import { recomputeAll } from "@/lib/matching";

const EMAIL_DOMAIN = "@demo.tunemate.test";

async function main() {
  const admin = createAdminClient();

  let removed = 0;
  const ids: string[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users) if (u.email?.endsWith(EMAIL_DOMAIN)) ids.push(u.id);
    if (data.users.length < 200) break;
  }
  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw error;
    removed++;
  }
  console.log(`Deleted ${removed} demo accounts.`);

  // Tracks and artists that no remaining playlist uses (the demo catalog).
  const orphanTracks = await collect(() =>
    admin.from("tracks").select("id, playlist_tracks(track_id)").is("playlist_tracks", null).limit(500),
  );
  console.log(`Deleted ${orphanTracks} unused tracks.`);
  const orphanArtists = await collect(() =>
    admin.from("artists").select("id, track_artists(artist_id)").is("track_artists", null).limit(500),
  );
  console.log(`Deleted ${orphanArtists} unused artists.`);

  async function collect(query: () => PromiseLike<{ data: { id: string }[] | null; error: unknown }>) {
    let total = 0;
    for (let i = 0; i < 200; i++) {
      const { data, error } = await query();
      if (error) throw error;
      if (!data?.length) break;
      const table = "playlist_tracks" in (data[0] as object) ? "tracks" : "artists";
      const { error: delErr } = await admin.from(table).delete().in("id", data.map((r) => r.id));
      if (delErr) throw delErr;
      total += data.length;
    }
    return total;
  }

  const r = await recomputeAll();
  console.log(`Recomputed matches for ${r.users} users (${r.pairs} pairs).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
