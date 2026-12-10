"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPreview } from "@tunemate/core/music/links";
import { isUuid } from "@tunemate/core/validate";
import { recomputeForUser } from "@/lib/matching";

export type ActionResult = { ok: true; status?: string } | { ok: false; error: string };

function refresh(otherId?: string) {
  revalidatePath("/matches");
  revalidatePath("/connections");
  if (otherId) revalidatePath(`/u/${otherId}`);
}

// ---------------------------------------------------------------------------
// Connections
// ---------------------------------------------------------------------------
export async function sendConnectionRequest(otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { supabase, user } = await requireUser();
  if (otherId === user.id) return { ok: false, error: "That's you!" };

  const { data: existing } = await supabase
    .from("connections")
    .select("id, requester_id, status")
    .or(`and(requester_id.eq.${user.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${user.id})`)
    .maybeSingle();

  if (existing) {
    // They already asked us: connecting back accepts.
    if (existing.status === "pending" && existing.requester_id === otherId) {
      const { error } = await supabase.from("connections").update({ status: "accepted" }).eq("id", existing.id);
      if (error) return { ok: false, error: "Couldn't accept the request." };
      refresh(otherId);
      return { ok: true, status: "accepted" };
    }
    return { ok: true, status: existing.status };
  }

  const { error } = await supabase.from("connections").insert({ requester_id: user.id, addressee_id: otherId });
  if (error) return { ok: false, error: "You can't connect with this person right now." };
  refresh(otherId);
  return { ok: true, status: "pending" };
}

export async function respondToRequest(connectionId: string, accept: boolean): Promise<ActionResult> {
  if (!isUuid(connectionId)) return { ok: false, error: "Invalid request." };
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("connections")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", connectionId)
    .eq("addressee_id", user.id)
    .eq("status", "pending")
    .select("requester_id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "That request is no longer available." };
  refresh(data.requester_id);
  return { ok: true, status: accept ? "accepted" : "declined" };
}

// ---------------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------------
export async function blockUser(otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { supabase, user } = await requireUser();
  if (otherId === user.id) return { ok: false, error: "You can't block yourself." };
  const { error } = await supabase.from("blocks").upsert({ blocker_id: user.id, blocked_id: otherId }, { ignoreDuplicates: true });
  if (error) return { ok: false, error: "Couldn't block this person." };

  await supabase
    .from("connections")
    .update({ status: "blocked" })
    .or(`and(requester_id.eq.${user.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${user.id})`);
  // Remove the pair from each other's matches immediately.
  await createAdminClient()
    .from("matches")
    .delete()
    .or(`and(user_id.eq.${user.id},other_id.eq.${otherId}),and(user_id.eq.${otherId},other_id.eq.${user.id})`);
  refresh(otherId);
  revalidatePath("/profile");
  return { ok: true };
}

export async function unblockUser(otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", otherId);
  if (error) return { ok: false, error: "Couldn't unblock this person." };

  // Undo what blocking did, unless they have also blocked us.
  const admin = createAdminClient();
  const { data: reverse } = await admin.from("blocks").select("blocker_id").eq("blocker_id", otherId).eq("blocked_id", user.id).maybeSingle();
  if (!reverse) {
    const { data: conn } = await admin
      .from("connections")
      .select("id")
      .eq("status", "blocked")
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${user.id})`)
      .maybeSingle();
    if (conn) {
      // Reopen a chat that had history; otherwise clear it so either side can connect again.
      const { count } = await admin.from("messages").select("id", { count: "exact", head: true }).eq("connection_id", conn.id);
      if (count) await admin.from("connections").update({ status: "accepted" }).eq("id", conn.id);
      else await admin.from("connections").delete().eq("id", conn.id);
    }
    await recomputeForUser(user.id);
  }
  refresh(otherId);
  revalidatePath("/profile");
  return { ok: true };
}

const REASONS = ["spam", "harassment", "inappropriate", "fake", "other"] as const;

export async function reportUser(input: {
  otherId: string;
  reason: string;
  details?: string;
  connectionId?: string;
}): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  if (!isUuid(input.otherId) || (input.connectionId && !isUuid(input.connectionId))) return { ok: false, error: "Invalid user." };
  if (!REASONS.includes(input.reason as (typeof REASONS)[number])) return { ok: false, error: "Pick a reason." };
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    reported_id: input.otherId,
    reason: input.reason,
    details: input.details?.slice(0, 1000) || null,
    connection_id: input.connectionId ?? null,
  });
  if (error) return { ok: false, error: "Couldn't send the report." };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------
export async function sendMessage(connectionId: string, body: string) {
  if (!isUuid(connectionId)) return { ok: false as const, error: "Invalid chat." };
  const { supabase, user } = await requireUser();
  const text = body.trim();
  if (!text) return { ok: false as const, error: "Message is empty." };
  if (text.length > 2000) return { ok: false as const, error: "Message is too long." };

  const preview = await buildPreview(text).catch(() => null);
  const { data, error } = await supabase
    .from("messages")
    .insert({ connection_id: connectionId, sender_id: user.id, body: text, preview })
    .select("id, connection_id, sender_id, body, preview, created_at")
    .single();
  // RLS rejects the insert unless the connection is accepted and nobody is blocked.
  if (error) return { ok: false as const, error: "You can't send messages in this chat." };
  return { ok: true as const, message: data };
}
