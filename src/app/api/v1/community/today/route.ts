import { body, json, outcome, readJson, route } from "@/server/api";
import { getSongsOfDay } from "@/server/services/feeds";
import { postSongOfDay } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** A day's songs (?day=YYYY-MM-DD, default today) with replies, reactions and the day strip. */
export const GET = route(async (ctx, req) => json(await getSongsOfDay(ctx, new URL(req.url).searchParams.get("day"))));

/** Share today's song. Body: { trackId, note? } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ trackId: string; note?: string }>(req);
  return outcome(await postSongOfDay(ctx, body.str(b.trackId, "trackId"), body.str(b.note, "note", true)));
});
