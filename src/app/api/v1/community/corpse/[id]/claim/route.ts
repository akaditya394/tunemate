import { outcome, route } from "@/server/api";
import { claimCorpseTurn } from "@/server/services/corpse";

export const dynamic = "force-dynamic";

/** Open games: take the next turn. */
export const POST = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await claimCorpseTurn(ctx, id)));
