import { body, outcome, readJson, route } from "@/server/api";
import { respondToMixtape } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Write back to whoever made you the tape. Body: { text } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ text: string }>(req);
  return outcome(await respondToMixtape(ctx, id, body.str(b.text, "text")));
});
