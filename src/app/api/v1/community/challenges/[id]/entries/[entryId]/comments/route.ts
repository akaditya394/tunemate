import { body, outcome, readJson, route } from "@/server/api";
import { commentOnSubmission } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Comment on someone's five. Body: { body } */
export const POST = route<{ id: string; entryId: string }>(async (ctx, req, { id, entryId }) => {
  const b = await readJson<{ body: string }>(req);
  return outcome(await commentOnSubmission(ctx, entryId, id, body.str(b.body, "body")));
});
