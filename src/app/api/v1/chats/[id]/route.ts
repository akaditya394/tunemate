import { json, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { getChat } from "@/server/services/social";

export const dynamic = "force-dynamic";

/** An open chat with its latest 200 messages (oldest first). New ones arrive via Supabase Realtime. */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => {
  const chat = await getChat(ctx, id);
  if (!chat) throw new ServiceError("This chat isn't available.", 404, "not_found");
  return json(chat);
});
