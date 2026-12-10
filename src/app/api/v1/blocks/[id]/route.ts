import { outcome, route } from "@/server/api";
import { unblock } from "@/server/services/social";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Unblock someone you blocked. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await unblock(ctx, id)));
