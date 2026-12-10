import { body, outcome, readJson, route } from "@/server/api";
import { replyWithSong } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Send a song back to someone's song of the day. Body: { trackId, note? } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ trackId: string; note?: string }>(req);
  return outcome(await replyWithSong(ctx, id, body.str(b.trackId, "trackId"), body.str(b.note, "note", true)));
});
