"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/social";
import type { ActionResult } from "@tunemate/core/api/people";

export type { ActionResult };

function refresh(otherId?: string) {
  revalidatePath("/matches");
  revalidatePath("/connections");
  if (otherId) revalidatePath(`/u/${otherId}`);
}

export async function sendConnectionRequest(otherId: string): Promise<ActionResult> {
  const r = await svc.connect(await requireUser(), otherId);
  if (r.ok && (r.status === "pending" || r.status === "accepted")) refresh(otherId);
  return r;
}

export async function respondToRequest(connectionId: string, accept: boolean): Promise<ActionResult> {
  const { otherId, ...r } = await svc.respond(await requireUser(), connectionId, accept);
  if (r.ok) refresh(otherId);
  return r;
}

export async function blockUser(otherId: string): Promise<ActionResult> {
  const r = await svc.block(await requireUser(), otherId);
  if (r.ok) {
    refresh(otherId);
    revalidatePath("/profile");
  }
  return r;
}

export async function unblockUser(otherId: string): Promise<ActionResult> {
  const r = await svc.unblock(await requireUser(), otherId);
  if (r.ok) {
    refresh(otherId);
    revalidatePath("/profile");
  }
  return r;
}

export async function reportUser(input: { otherId: string; reason: string; details?: string; connectionId?: string }): Promise<ActionResult> {
  return svc.report(await requireUser(), input as Parameters<typeof svc.report>[1]);
}

export async function sendMessage(connectionId: string, body: string) {
  return svc.sendMessage(await requireUser(), connectionId, body);
}
