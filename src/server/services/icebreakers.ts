/**
 * Icebreaker questions built from what two people share. Taste profiles are private to their owner,
 * so they're read on the server and only the resulting questions leave it.
 */
import { overLimit } from "../rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@tunemate/core/validate";
import { buildIcebreakers, pickIcebreakers, type Icebreaker } from "@tunemate/core/icebreakers";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import type { ChatMessage, IcebreakersResult } from "@tunemate/core/api/people";
import type { Ctx } from "../context";
import { sendMessage } from "./social";

/** Questions shown within this window are skipped when picking new ones. */
const RECENT_DAYS = 14;
/** The same set is shown again until it's refreshed or this many hours pass. */
const KEEP_HOURS = 12;

/** Who the two people are to each other. Null when they can't interact. */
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
  return { connectionId: conn?.status === "accepted" ? (conn.id as string) : null };
}

async function candidates(userId: string, otherId: string) {
  const { data } = await createAdminClient().from("taste_profiles").select("user_id, public_profile").in("user_id", [userId, otherId]);
  const get = (id: string) => (data?.find((r) => r.user_id === id)?.public_profile as TasteProfile | undefined) ?? null;
  return buildIcebreakers(get(userId), get(otherId));
}

export async function getIcebreakers({ supabase, user }: Ctx, otherId: string, refresh = false): Promise<IcebreakersResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid member." };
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
  ctx: Ctx,
  otherId: string,
  key: unknown,
): Promise<{ ok: true; connectionId: string; message: ChatMessage } | { ok: false; error: string }> {
  const slow = await overLimit(ctx.user.id, "message");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(otherId) || typeof key !== "string" || key.length > 200) return { ok: false, error: "Invalid question." };
  const rel = await relationship(ctx.user.id, otherId);
  if (!rel?.connectionId) return { ok: false, error: "Connect first: questions can be sent once you're both in a chat." };
  const q = (await candidates(ctx.user.id, otherId)).find((x) => x.key === key);
  if (!q) return { ok: false, error: "That question is out of date. Refresh for new ones." };
  const r = await sendMessage(ctx, rel.connectionId, q.text);
  if (!r.ok) return r;
  return { ok: true, connectionId: rel.connectionId, message: r.message };
}
