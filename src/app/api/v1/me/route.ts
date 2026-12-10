import { body, json, readJson, route } from "@/server/api";
import { deleteAccount } from "@/server/services/account";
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

/** Delete the account and everything in it. Body `{ confirm: "DELETE" }`; 400 without it. */
export const DELETE = route(async (ctx, req) => {
  const { confirm } = await readJson<{ confirm: string }>(req);
  await deleteAccount(ctx, body.str(confirm, "confirm"));
  return json<SaveResult>({ ok: true });
});
