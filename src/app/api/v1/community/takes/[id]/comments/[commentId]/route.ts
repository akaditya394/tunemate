import { outcome, route } from "@/server/api";
import { deleteTakeComment } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Delete your comment. */
export const DELETE = route<{ id: string; commentId: string }>(async (ctx, _req, { id, commentId }) => outcome(await deleteTakeComment(ctx, commentId, id)));
