/** Musical DNA: the member's own taste profile. Shared by /taste and /api/v1/taste. */
import type { TasteProfile } from "@tunemate/core/taste/profile";
import type { Taste } from "@tunemate/core/api/v1";
import type { Ctx } from "../context";

export async function getTaste({ supabase, user }: Ctx): Promise<Taste> {
  const { data } = await supabase.from("taste_profiles").select("profile, public_profile, updated_at").eq("user_id", user.id).maybeSingle();
  const profile = (data?.profile as TasteProfile | undefined) ?? null;
  return {
    profile: profile && profile.trackCount > 0 ? profile : null,
    shareable: Boolean((data?.public_profile as TasteProfile | undefined)?.trackCount),
    updated_at: data?.updated_at ?? null,
  };
}
