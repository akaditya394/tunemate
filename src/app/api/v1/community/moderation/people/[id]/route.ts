import { outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { settlePersonReport } from "@/server/services/moderation";

export const dynamic = "force-dynamic";

/** Admins: close a report about a person. Body: { action: "resolve" | "dismiss" } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { action } = await readJson<{ action: string }>(req);
  if (action !== "resolve" && action !== "dismiss") throw new ServiceError("`action` must be resolve or dismiss.");
  return outcome(await settlePersonReport(ctx, id, action));
});
