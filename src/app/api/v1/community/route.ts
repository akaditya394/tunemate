import type { CommunityHub } from "@tunemate/core/api/community";
import { json, route } from "@/server/api";
import { getHub } from "@/server/services/feeds";
import { getFrontSongs } from "@/server/services/frontpage";

export const dynamic = "force-dynamic";

/** The community hub: what's waiting in each corner, and songs more than one member has. */
export const GET = route(async (ctx) => {
  const [hub, goingRound] = await Promise.all([getHub(ctx), getFrontSongs()]);
  return json<CommunityHub>({ ...hub, goingRound });
});
