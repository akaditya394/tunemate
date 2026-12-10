import { body, json, outcome, readJson, route } from "@/server/api";
import { getCorpseGames } from "@/server/services/corpse-reads";
import { createCorpse } from "@/server/services/corpse";
import type { CreateCorpseInput } from "@tunemate/core/api/community";
import type { CorpseMode } from "@tunemate/core/corpse/shared";

export const dynamic = "force-dynamic";

/** Your games, open games to join, and revealed chains. */
export const GET = route(async (ctx) => json(await getCorpseGames(ctx)));

/** Start a chain with its opening song. */
export const POST = route(async (ctx, req) => {
  const b = await readJson<CreateCorpseInput>(req);
  return outcome(
    await createCorpse(ctx, {
      theme: body.str(b.theme, "theme", true),
      mode: body.str(b.mode, "mode") as CorpseMode,
      turnHours: body.num(b.turnHours, "turnHours"),
      inviteeIds: b.inviteeIds === undefined ? [] : body.strings(b.inviteeIds, "inviteeIds", 20),
      firstTrackId: body.str(b.firstTrackId, "firstTrackId"),
    }),
  );
});
