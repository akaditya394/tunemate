import { outcome, route } from "@/server/api";
import { deleteSongOfDay } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Delete your song of the day. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await deleteSongOfDay(ctx, id)));
