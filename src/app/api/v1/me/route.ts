import { json, readJson, route } from "@/server/api";
import { getMe, updateProfile } from "@/server/services/profile";
import type { Me, ProfileInput, SaveResult } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";

/** The signed-in member's profile. */
export const GET = route(async (ctx) => json<Me>(await getMe(ctx)));

/** Update the profile; validation errors come back as 400 `{ error }`. */
export const PATCH = route(async (ctx, req) => {
  const result = await updateProfile(ctx, await readJson<ProfileInput>(req));
  return json<SaveResult>(result, "error" in result ? 400 : 200);
});
