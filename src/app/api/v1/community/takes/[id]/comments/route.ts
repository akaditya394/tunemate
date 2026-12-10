import { body, outcome, readJson, route } from "@/server/api";
import { commentOnTake } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Comment, or reply to a comment (replies thread one level deep). Body: { body, parentId? } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ body: string; parentId?: string | null }>(req);
  return outcome(await commentOnTake(ctx, id, body.str(b.body, "body"), b.parentId ? body.str(b.parentId, "parentId") : null));
});
