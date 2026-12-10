import { readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { removePlaylist, setPlaylistHidden } from "@/server/services/playlists";
import type { PlaylistPatch } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";

type Params = { id: string };

/** Show or hide a playlist from matching. */
export const PATCH = route<Params>(async (ctx, req, { id }) => {
  const { hidden } = await readJson<PlaylistPatch>(req);
  if (typeof hidden !== "boolean") throw new ServiceError("`hidden` must be true or false.");
  await setPlaylistHidden(ctx, id, hidden);
  return new Response(null, { status: 204 });
});

/** Remove a playlist from the crate. */
export const DELETE = route<Params>(async (ctx, _req, { id }) => {
  await removePlaylist(ctx, id);
  return new Response(null, { status: 204 });
});
