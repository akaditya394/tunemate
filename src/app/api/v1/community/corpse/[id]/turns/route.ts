import { body, outcome, readJson, route } from "@/server/api";
import { playCorpseTurn } from "@/server/services/corpse";
import type { PlayTurnInput } from "@tunemate/core/api/community";

export const dynamic = "force-dynamic";

/** Add your song, saying how it connects to the one before. */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<PlayTurnInput>(req);
  return outcome(
    await playCorpseTurn(ctx, {
      gameId: id,
      position: body.num(b.position, "position"),
      trackId: body.str(b.trackId, "trackId"),
      connection: body.str(b.connection, "connection"),
      explanation: body.str(b.explanation, "explanation"),
    }),
  );
});
