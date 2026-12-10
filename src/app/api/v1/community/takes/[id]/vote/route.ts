import { body, outcome, readJson, route } from "@/server/api";
import { voteHotTake } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Agree (true), disagree (false) or clear your vote (null). Body: { agree } */
export const PUT = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ agree: boolean | null }>(req);
  return outcome(await voteHotTake(ctx, id, b.agree === null ? null : body.bool(b.agree, "agree")));
});
