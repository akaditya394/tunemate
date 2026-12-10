import { json, readJson, route } from "@/server/api";
import { addPlaylists, getCrate } from "@/server/services/playlists";
import type { AddPlaylistsInput, AddPlaylistsResult, Crate } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";
// Importing fetches each playlist from its platform, then recomputes matches.
export const maxDuration = 60;

/** The member's crate: playlists plus connected music accounts. */
export const GET = route(async (ctx) => json<Crate>(await getCrate(ctx)));

/** Import pasted playlist links. A paste-level problem is a 400 `{ error }`; per-link results are 200. */
export const POST = route(async (ctx, req) => {
  const { links } = await readJson<AddPlaylistsInput>(req);
  const result = await addPlaylists(ctx, typeof links === "string" ? links : "");
  return json<AddPlaylistsResult>(result, result.error ? 400 : 200);
});
