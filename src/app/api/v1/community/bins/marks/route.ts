import { body, outcome, readJson, route } from "@/server/api";
import { markBinTrack } from "@/server/services/bins";
import type { BinMark } from "@tunemate/core/api/community";

export const dynamic = "force-dynamic";

/** Save, mark interesting or skip a song (on: false undoes it). Body: { trackKey, mark, on } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ trackKey: string; mark: BinMark; on: boolean }>(req);
  return outcome(await markBinTrack(ctx, body.str(b.trackKey, "trackKey"), body.str(b.mark, "mark") as BinMark, body.bool(b.on, "on")));
});
