import { outcome, readJson, route } from "@/server/api";
import { report } from "@/server/services/social";
import type { ReportInput } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";

/** Report a member to the moderators. */
export const POST = route(async (ctx, req) => outcome(await report(ctx, await readJson<ReportInput>(req))));
