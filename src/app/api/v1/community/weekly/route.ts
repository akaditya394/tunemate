import { json, route } from "@/server/api";
import { getLatestWeekly } from "@/server/services/weekly";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The latest issue (?preview=1: admins proof the week in progress). */
export const GET = route(async (ctx, req) => json(await getLatestWeekly(ctx, { preview: new URL(req.url).searchParams.get("preview") === "1" })));
