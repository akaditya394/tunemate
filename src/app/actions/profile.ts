"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { recomputeForUser } from "@/lib/matching";

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

export async function updateProfile(_prev: ProfileState | null, formData: FormData): Promise<ProfileState> {
  const { supabase, user } = await requireUser();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const ageRaw = String(formData.get("age") ?? "").trim();
  const age = ageRaw ? Number(ageRaw) : null;
  if (age !== null && (!Number.isInteger(age) || age < 18 || age > 100)) return { error: "Age must be a whole number from 18 to 100, or left empty." };
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim();
  const discoverable = formData.get("discoverable") === "on";

  if (!displayName || displayName.length > 50) return { error: "Display name must be 1–50 characters." };
  if (bio.length > 280) return { error: "Bio must be 280 characters or less." };
  if (city.length > 60) return { error: "City must be 60 characters or less." };

  // Only accept avatars from our own storage bucket.
  const storagePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
  if (avatarUrl && !avatarUrl.startsWith(storagePrefix)) return { error: "Invalid photo." };

  const { data: before } = await supabase.from("profiles").select("discoverable").eq("id", user.id).single();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      bio: bio || null,
      city: city || null,
      age,
      avatar_url: avatarUrl || null,
      discoverable,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { error: "Couldn't save your profile." };

  if (before?.discoverable !== discoverable) await recomputeForUser(user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
