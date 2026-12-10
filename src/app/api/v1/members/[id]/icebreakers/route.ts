import { outcome, readJson, route } from "@/server/api";
import { getIcebreakers, sendIcebreaker } from "@/server/services/icebreakers";

export const dynamic = "force-dynamic";

/** Questions from what you both share. ?refresh=1 picks new ones. */
export const GET = route<{ id: string }>(async (ctx, req, { id }) =>
  outcome(await getIcebreakers(ctx, id, new URL(req.url).searchParams.get("refresh") === "1")),
);

/** Send one of the questions into your chat with them. Body: { key }. */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { key } = await readJson<{ key: string }>(req);
  return outcome(await sendIcebreaker(ctx, id, key));
});
