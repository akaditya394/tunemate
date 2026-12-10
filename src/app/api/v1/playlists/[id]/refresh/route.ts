import { route } from "@/server/api";
import { refreshPlaylist } from "@/server/services/playlists";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Re-fetch a playlist from its platform and recompute matches. */
export const POST = route<{ id: string }>(async (ctx, _req, { id }) => {
  await refreshPlaylist(ctx, id);
  return new Response(null, { status: 204 });
});
