import { outcome, route } from "@/server/api";
import { deleteSubmissionComment } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Delete your comment on an entry. */
export const DELETE = route<{ id: string; commentId: string }>(async (ctx, _req, { id, commentId }) => outcome(await deleteSubmissionComment(ctx, commentId, id)));
