import { outcome, route } from "@/server/api";
import { deleteSongReply } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Remove a song you sent back. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await deleteSongReply(ctx, id)));
