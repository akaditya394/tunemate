import { outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { moderateReport } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Admins: hide the reported item or dismiss the report. Body: { action: "hide" | "dismiss" } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { action } = await readJson<{ action: string }>(req);
  if (action !== "hide" && action !== "dismiss") throw new ServiceError("`action` must be hide or dismiss.");
  return outcome(await moderateReport(ctx, id, action));
});
