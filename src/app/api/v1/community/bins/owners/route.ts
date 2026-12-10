import { body, outcome, readJson, route } from "@/server/api";
import { revealBinOwners } from "@/server/services/bins";

export const dynamic = "force-dynamic";

/** "Who's got this?": records your interest, then names owners who can be found (discoverable, no blocks). Body: { trackKey } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ trackKey: string }>(req);
  return outcome(await revealBinOwners(ctx, body.str(b.trackKey, "trackKey")));
});
