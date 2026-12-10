import { json, outcome, readJson, route } from "@/server/api";
import { connect, getInbox } from "@/server/services/social";
import type { ConnectInput } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";

/** Requests waiting on you, requests you sent, and your chats. */
export const GET = route(async (ctx) => json(await getInbox(ctx)));

/** Ask to connect (accepts instead if they already asked you). Body: { otherId }. */
export const POST = route(async (ctx, req) => {
  const { otherId } = await readJson<ConnectInput>(req);
  return outcome(await connect(ctx, String(otherId ?? "")));
});
