"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import * as profile from "@/server/services/profile";
import * as account from "@/server/services/account";
import { ServiceError } from "@/server/context";

// Thin wrapper: the logic lives in src/server/services/profile.ts (shared with /api/v1/me).

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

export async function updateProfile(_prev: ProfileState | null, formData: FormData): Promise<ProfileState> {
  const ctx = await requireUser();
  const ageRaw = String(formData.get("age") ?? "").trim();
  const result = await profile.updateProfile(ctx, {
    display_name: String(formData.get("display_name") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    city: String(formData.get("city") ?? ""),
    age: ageRaw ? Number(ageRaw) : null,
    avatar_url: String(formData.get("avatar_url") ?? ""),
    discoverable: formData.get("discoverable") === "on",
  });
  if ("error" in result) return { error: result.error };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Delete the account (see src/server/services/account.ts), then sign out of this browser. */
export async function deleteMyAccount(confirmation: string): Promise<ProfileState> {
  const ctx = await requireUser();
  try {
    await account.deleteAccount(ctx, confirmation);
  } catch (e) {
    return { error: e instanceof ServiceError ? e.message : "Couldn't delete your account. Try again in a minute." };
  }
  await ctx.supabase.auth.signOut();
  return { ok: true };
}
