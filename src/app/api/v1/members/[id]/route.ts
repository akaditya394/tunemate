import { json, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { getMember } from "@/server/services/people";

export const dynamic = "force-dynamic";

/** A member's profile. Hidden, blocked and nonexistent members are all the same 404. */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => {
  const member = await getMember(ctx, id);
  if (!member) throw new ServiceError("This listener isn't available.", 404, "not_found");
  return json(member);
});
