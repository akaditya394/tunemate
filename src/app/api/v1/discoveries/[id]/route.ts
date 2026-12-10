import { outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { actOnDiscovery } from "@/server/services/people";
import type { DiscoveryAction } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";

/** Interested (sends a connection request) or skip a discovery. */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { action } = await readJson<DiscoveryAction>(req);
  if (action !== "interested" && action !== "skip") throw new ServiceError("`action` must be \"interested\" or \"skip\".");
  return outcome(await actOnDiscovery(ctx, id, action));
});
