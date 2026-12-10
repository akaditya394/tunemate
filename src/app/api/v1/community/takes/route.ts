import { body, json, outcome, readJson, route } from "@/server/api";
import { getTakes } from "@/server/services/feeds";
import { postHotTake } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Hot takes, ?sort=latest|popular */
export const GET = route(async (ctx, req) => json(await getTakes(ctx, new URL(req.url).searchParams.get("sort") === "popular" ? "popular" : "latest")));

/** Post a take. Body: { body } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ body: string }>(req);
  return outcome(await postHotTake(ctx, body.str(b.body, "body")));
});
