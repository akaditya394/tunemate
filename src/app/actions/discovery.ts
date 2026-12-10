"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { actOnDiscovery } from "@/server/services/people";
import type { ActionResult } from "@tunemate/core/api/people";

/**
 * "Interested" = a connection request. If they were already interested in you, it becomes
 * mutual right away and chat opens.
 */
export async function discoveryInterested(otherId: string): Promise<ActionResult> {
  const r = await actOnDiscovery(await requireUser(), otherId, "interested");
  revalidatePath("/matches");
  revalidatePath("/connections");
  if (r.ok) revalidatePath(`/u/${otherId}`);
  return r;
}

export async function discoverySkip(otherId: string): Promise<ActionResult> {
  const r = await actOnDiscovery(await requireUser(), otherId, "skip");
  revalidatePath("/matches");
  return r;
}
