import { found, json, outcome, route } from "@/server/api";
import { getCorpseGame } from "@/server/services/corpse-reads";
import { cancelCorpse } from "@/server/services/corpse";

export const dynamic = "force-dynamic";

/** A game, folded: your own turns (plus the song before yours on your turn) until the reveal. */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => json(found(await getCorpseGame(ctx, id), "This game")));

/** The creator calls a running game off. */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await cancelCorpse(ctx, id)));
