"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { markDiscovery } from "@/lib/discovery";
import { sendConnectionRequest, type ActionResult } from "./social";

/**
 * "Interested" = a connection request. If they were already interested in you, it becomes
 * mutual right away and chat opens (sendConnectionRequest accepts their pending request).
 */
export async function discoveryInterested(otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { user } = await requireUser();
  const r = await sendConnectionRequest(otherId);
  if (r.ok) await markDiscovery(user.id, otherId, "interested").catch(() => null);
  revalidatePath("/matches");
  return r;
}

export async function discoverySkip(otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { user } = await requireUser();
  await markDiscovery(user.id, otherId, "skipped");
  revalidatePath("/matches");
  return { ok: true };
}
