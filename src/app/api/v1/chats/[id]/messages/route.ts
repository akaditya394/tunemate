import { outcome, readJson, route } from "@/server/api";
import { sendMessage } from "@/server/services/social";
import type { SendMessageInput } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Send a message. Song links get a playable preview card. Body: { body }. */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { body } = await readJson<SendMessageInput>(req);
  return outcome(await sendMessage(ctx, id, typeof body === "string" ? body : ""));
});
