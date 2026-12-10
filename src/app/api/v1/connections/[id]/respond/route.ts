import { outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { respond } from "@/server/services/social";
import type { RespondInput } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";

/** Accept or decline a request addressed to you. Body: { accept }. */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const { accept } = await readJson<RespondInput>(req);
  if (typeof accept !== "boolean") throw new ServiceError("`accept` must be true or false.");
  const { otherId: _otherId, ...r } = await respond(ctx, id, accept);
  return outcome(r);
});
