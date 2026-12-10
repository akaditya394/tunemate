import { found, json, outcome, route } from "@/server/api";
import { getTake } from "@/server/services/feeds";
import { deleteHotTake } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** A take with its argument (comments, one level of replies). */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => json(found(await getTake(ctx, id), "This take")));

/** Delete your take. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await deleteHotTake(ctx, id)));
