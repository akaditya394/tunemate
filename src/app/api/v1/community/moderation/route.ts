import { found, json, route } from "@/server/api";
import { getModerationQueue } from "@/server/services/moderation";

export const dynamic = "force-dynamic";

/** Admins: open reports with what was reported. */
export const GET = route(async (ctx) => json(found(await getModerationQueue(ctx), "This page")));
