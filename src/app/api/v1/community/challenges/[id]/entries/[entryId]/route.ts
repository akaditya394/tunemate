import { outcome, route } from "@/server/api";
import { withdrawSubmission } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Withdraw your entry. */
export const DELETE = route<{ id: string; entryId: string }>(async (ctx, _req, { id, entryId }) => outcome(await withdrawSubmission(ctx, entryId, id)));
