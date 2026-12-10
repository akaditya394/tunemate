import { outcome, readJson, route } from "@/server/api";
import { block } from "@/server/services/social";

export const dynamic = "force-dynamic";

/** Block someone: ends the connection and removes the pair from each other's matches. Body: { otherId }. */
export const POST = route(async (ctx, req) => {
  const { otherId } = await readJson<{ otherId: string }>(req);
  return outcome(await block(ctx, String(otherId ?? "")));
});
