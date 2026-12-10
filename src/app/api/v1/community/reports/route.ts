import { body, outcome, readJson, route } from "@/server/api";
import { reportContent } from "@/server/services/community";
import type { ReportTarget } from "@tunemate/core/api/community";

export const dynamic = "force-dynamic";

/** Report a post or comment to the moderators. Body: { type, targetId, reason, details? } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ type: string; targetId: string; reason: string; details?: string }>(req);
  return outcome(await reportContent(ctx, body.str(b.type, "type") as ReportTarget, body.str(b.targetId, "targetId"), body.str(b.reason, "reason"), body.str(b.details, "details", true)));
});
