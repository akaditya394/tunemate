import { found, json, outcome, route } from "@/server/api";
import { getChallenge } from "@/server/services/feeds";
import { deleteChallenge } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** A challenge with everyone's five. Upcoming prompts are a 404 until they open. */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => json(found(await getChallenge(ctx, id), "This challenge")));

/** Admins: delete a challenge. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await deleteChallenge(ctx, id)));
