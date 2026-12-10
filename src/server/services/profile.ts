/** The signed-in member's own profile. Shared by the profile page, its action and /api/v1/me. */
import { recomputeForUser } from "@/lib/matching";
import { checkProfile } from "@tunemate/core/api/rules";
import type { Me, ProfileInput, SaveResult } from "@tunemate/core/api/v1";
import { ServiceError, type Ctx } from "../context";

const avatarPrefix = (userId: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${userId}/`;

export async function getMe({ supabase, user }: Ctx): Promise<Me> {
  const { data } = await supabase.from("profiles").select("display_name, avatar_url, bio, city, age, discoverable").eq("id", user.id).maybeSingle();
  if (!data) throw new ServiceError("Profile not found.", 404, "not_found");
  return { id: user.id, email: user.email ?? null, ...data };
}

export async function updateProfile({ supabase, user }: Ctx, input: Partial<ProfileInput>): Promise<SaveResult> {
  const check = checkProfile(input, avatarPrefix(user.id));
  if (!check.ok) return { error: check.error };

  const { data: before } = await supabase.from("profiles").select("discoverable").eq("id", user.id).single();
  const { error } = await supabase
    .from("profiles")
    .update({ ...check.value, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return { error: "Couldn't save your profile." };

  if (before?.discoverable !== check.value.discoverable) await recomputeForUser(user.id);
  return { ok: true };
}
