import { found, json, route } from "@/server/api";
import { getWeeklyIssue } from "@/server/services/weekly";

export const dynamic = "force-dynamic";

/** A back issue by number. */
export const GET = route<{ no: string }>(async (ctx, _req, { no }) => json(found(await getWeeklyIssue(ctx, Number(no)), "This issue")));
