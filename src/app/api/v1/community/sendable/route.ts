import { json, route } from "@/server/api";
import { getSendable } from "@/server/services/mixtapes";

export const dynamic = "force-dynamic";

/** People you can send mixtapes and game invites to: your matches and accepted connections. */
export const GET = route(async (ctx) => json({ people: await getSendable(ctx) }));
