"use server";

import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@tunemate/core/validate";
import { buildIcebreakers, pickIcebreakers, type Icebreaker } from "@tunemate/core/icebreakers";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { sendMessage } from "./social";
import type { ChatMessage } from "@/app/(app)/chat/[id]/ChatRoom";

/** Questions shown within this window are skipped when picking new ones. */
const RECENT_DAYS = 14;
/** The same set is shown again until it's refreshed or this many hours pass. */
const KEEP_HOURS = 12;

type Result = { ok: true; questions: Icebreaker[]; connectionId: string | null } | { ok: false; error: string };

/** Who the two people are to each other, checked with the server client. Null when they can't interact. */
async function relationship(userId: string, otherId: string) {
  const admin = createAdminClient();
  const pair = `and(requester_id.eq.${userId},addressee_id.eq.${otherId}),and(requester_id.eq.${otherId},addressee_id.eq.${userId})`;
  const [{ data: block }, { data: match }, { data: conn }] = await Promise.all([
    admin.from("blocks").select("blocker_id").or(`and(blocker_id.eq.${userId},blocked_id.eq.${otherId}),and(blocker_id.eq.${otherId},blocked_id.eq.${userId})`).limit(1),
    admin.from("matches").select("score").eq("user_id", userId).eq("other_id", otherId).maybeSingle(),
    admin.from("connections").select("id, status").or(pair).maybeSingle(),
  ]);
  if (block?.length) return null;
  const connected = conn && (conn.status === "accepted" || conn.status === "pending");
  if (!match && !connected) return null;
  return { connectionId: conn?.status === "accepted" ? conn.id : null };
}

async function candidates(userId: string, otherId: string) {
  // Taste profiles are private to their owner, so they're read on the server and only the
  // resulting questions (built from things the two people share) leave it.
  const { data } = await createAdminClient().from("taste_profiles").select("user_id, public_profile").in("user_id", [userId, otherId]);
  const get = (id: string) => (data?.find((r) => r.user_id === id)?.public_profile as TasteProfile | undefined) ?? null;
  return buildIcebreakers(get(userId), get(otherId));
}

export async function getIcebreakers(otherId: string, refresh = false): Promise<Result> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid member." };
  const { supabase, user } = await requireUser();
  if (otherId === user.id) return { ok: false, error: "That's you!" };
  const rel = await relationship(user.id, otherId);
  if (!rel) return { ok: false, error: "Icebreakers are only for your matches and connections." };

  const all = await candidates(user.id, otherId);
  const since = new Date(Date.now() - RECENT_DAYS * 86400_000).toISOString();
  const { data: history } = await supabase
    .from("icebreaker_history")
    .select("question_key, shown_at")
    .eq("user_id", user.id)
    .eq("other_id", otherId)
    .gte("shown_at", since)
    .order("shown_at", { ascending: false });

  // Show the current set again unless asked for new ones.
  if (!refresh && history?.length) {
    const latest = history[0].shown_at;
    if (Date.now() - new Date(latest).getTime() < KEEP_HOURS * 3600_000) {
      const keys = history.filter((h) => h.shown_at === latest).map((h) => h.question_key);
      const current = keys.map((k) => all.find((q) => q.key === k)).filter((q): q is Icebreaker => !!q);
      if (current.length >= 2) return { ok: true, questions: current, connectionId: rel.connectionId };
    }
  }

  const picked = pickIcebreakers(all, new Set((history ?? []).map((h) => h.question_key)));
  const shownAt = new Date().toISOString();
  await supabase
    .from("icebreaker_history")
    .upsert(picked.map((q) => ({ user_id: user.id, other_id: otherId, question_key: q.key, shown_at: shownAt })), {
      onConflict: "user_id,other_id,question_key",
    });
  return { ok: true, questions: picked, connectionId: rel.connectionId };
}

export async function sendIcebreaker(
  otherId: string,
  key: string,
): Promise<{ ok: true; connectionId: string; message: ChatMessage } | { ok: false; error: string }> {
  if (!isUuid(otherId) || typeof key !== "string" || key.length > 200) return { ok: false, error: "Invalid question." };
  const { user } = await requireUser();
  const rel = await relationship(user.id, otherId);
  if (!rel?.connectionId) return { ok: false, error: "Connect first: questions can be sent once you're both in a chat." };
  const q = (await candidates(user.id, otherId)).find((x) => x.key === key);
  if (!q) return { ok: false, error: "That question is out of date. Refresh for new ones." };
  const r = await sendMessage(rel.connectionId, q.text);
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, connectionId: rel.connectionId, message: r.message as ChatMessage };
}
