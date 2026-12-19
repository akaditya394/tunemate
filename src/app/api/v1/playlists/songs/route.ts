import { body, json, readJson, route } from "@/server/api";
import { addSongList } from "@/server/services/playlists";
import type { AddSongListInput, AddSongListResult } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";
// Looks songs up at one request a second, then recomputes matches.
export const maxDuration = 60;

/** Save a typed list of songs as a playlist. */
export const POST = route(async (ctx, req) => {
  const { title, songs } = await readJson<AddSongListInput>(req);
  return json<AddSongListResult>(await addSongList(ctx, { title: body.str(title, "title", true), songs: body.str(songs, "songs") }));
});
