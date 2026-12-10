import { body, json, outcome, readJson, route } from "@/server/api";
import { getMixtapes } from "@/server/services/mixtapes";
import { createMixtape } from "@/server/services/community";
import type { CreateMixtapeInput } from "@tunemate/core/api/community";

export const dynamic = "force-dynamic";

/** Tapes in your mailbox and tapes you sent. */
export const GET = route(async (ctx) => json(await getMixtapes(ctx)));

/** Make a tape: 5–10 songs from your playlists, for up to 10 matches or connections. */
export const POST = route(async (ctx, req) => {
  const b = await readJson<CreateMixtapeInput>(req);
  return outcome(
    await createMixtape(ctx, {
      title: body.str(b.title, "title"),
      description: body.str(b.description, "description", true),
      theme: body.str(b.theme, "theme"),
      trackIds: body.strings(b.trackIds, "trackIds", 20),
      recipientIds: body.strings(b.recipientIds, "recipientIds", 20),
    }),
  );
});
