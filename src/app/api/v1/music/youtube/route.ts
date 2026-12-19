import { route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { disconnectMusicAccount } from "@/server/services/music";

export const dynamic = "force-dynamic";

/** Disconnect YouTube (revoked at Google too). Playlists picked from the account are removed with it. */
export const DELETE = route(async (ctx) => {
  const r = await disconnectMusicAccount(ctx, "youtube");
  if (!r.ok) throw new ServiceError(r.error);
  return new Response(null, { status: 204 });
});
