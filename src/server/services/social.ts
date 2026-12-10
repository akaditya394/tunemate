/**
 * Connections, chat and safety. One implementation for the web (pages + server actions) and /api/v1.
 * RLS is the backstop for every write: the user-scoped client can only touch rows the member may.
 */
import { overLimit } from "../rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { displayName, notify } from "@/server/push";
import { recomputeForUser } from "@/lib/matching";
import { buildPreview } from "@tunemate/core/music/links";
import { isUuid } from "@tunemate/core/validate";
import {
  checkMessage,
  REPORT_REASONS,
  type ActionResult,
  type Chat,
  type ChatMessage,
  type ChatSummary,
  type Inbox,
  type InboxEntry,
  type PersonLite,
  type ReportInput,
  type SendMessageResult,
} from "@tunemate/core/api/people";
import type { Ctx } from "../context";

const pairFilter = (a: string, b: string) => `and(requester_id.eq.${a},addressee_id.eq.${b}),and(requester_id.eq.${b},addressee_id.eq.${a})`;
const MESSAGE_COLUMNS = "id, connection_id, sender_id, body, preview, created_at";

// ---------------------------------------------------------------- Connections

/** Ask to connect; if they already asked you, this accepts and the chat opens. */
export async function connect({ supabase, user }: Ctx, otherId: string): Promise<ActionResult> {
  const slow = await overLimit(user.id, "connect");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  if (otherId === user.id) return { ok: false, error: "That's you!" };

  const { data: existing } = await supabase.from("connections").select("id, requester_id, status").or(pairFilter(user.id, otherId)).maybeSingle();
  if (existing) {
    if (existing.status === "pending" && existing.requester_id === otherId) {
      const { error } = await supabase.from("connections").update({ status: "accepted" }).eq("id", existing.id);
      if (error) return { ok: false, error: "Couldn't accept the request." };
      notify([otherId], { kind: "accepted", from: await displayName(user.id), connectionId: existing.id });
      return { ok: true, status: "accepted" };
    }
    return { ok: true, status: existing.status };
  }
  const { error } = await supabase.from("connections").insert({ requester_id: user.id, addressee_id: otherId });
  if (error) return { ok: false, error: "You can't connect with this person right now." };
  notify([otherId], { kind: "request", from: await displayName(user.id), fromId: user.id });
  return { ok: true, status: "pending" };
}

/** Accept or decline a request addressed to you. Returns the requester's id for page refreshes. */
export async function respond({ supabase, user }: Ctx, connectionId: string, accept: boolean): Promise<ActionResult & { otherId?: string }> {
  if (!isUuid(connectionId)) return { ok: false, error: "Invalid request." };
  const { data, error } = await supabase
    .from("connections")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", connectionId)
    .eq("addressee_id", user.id)
    .eq("status", "pending")
    .select("requester_id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "That request is no longer available." };
  // A yes is worth a buzz; a no stays quiet.
  if (accept) notify([data.requester_id], { kind: "accepted", from: await displayName(user.id), connectionId });
  return { ok: true, status: accept ? "accepted" : "declined", otherId: data.requester_id };
}

/** Requests, sent requests and chats, with match scores and each chat's last message. */
export async function getInbox({ supabase, user }: Ctx): Promise<Inbox> {
  type Row = { id: string; requester_id: string; addressee_id: string; status: string; created_at: string; requester: PersonLite | null; addressee: PersonLite | null };
  const { data } = await supabase
    .from("connections")
    .select(
      "id, requester_id, addressee_id, status, created_at, requester:profiles!connections_requester_id_fkey(id, display_name, avatar_url), addressee:profiles!connections_addressee_id_fkey(id, display_name, avatar_url)",
    )
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .in("status", ["pending", "accepted"])
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  const rows = (data ?? [])
    .map((c) => ({ ...c, other: c.requester_id === user.id ? c.addressee : c.requester }))
    .filter((c): c is typeof c & { other: PersonLite } => !!c.other);

  const scores = new Map<string, number>();
  const otherIds = rows.map((r) => r.other.id);
  if (otherIds.length) {
    const { data: m } = await supabase.from("matches").select("other_id, score").eq("user_id", user.id).in("other_id", otherIds);
    m?.forEach((x) => scores.set(x.other_id, x.score));
  }
  const entry = (c: (typeof rows)[number]): InboxEntry => ({ connectionId: c.id, other: c.other, score: scores.get(c.other.id) ?? null, created_at: c.created_at });

  const accepted = rows.filter((c) => c.status === "accepted");
  const last = new Map<string, { body: string; created_at: string; sender_id: string }>();
  if (accepted.length) {
    const { data: msgs } = await supabase
      .from("messages")
      .select("connection_id, body, created_at, sender_id")
      .in("connection_id", accepted.map((c) => c.id))
      .order("created_at", { ascending: false })
      .limit(300);
    msgs?.forEach((m) => {
      if (!last.has(m.connection_id)) last.set(m.connection_id, m);
    });
  }
  const chats: ChatSummary[] = accepted
    .map((c) => {
      const l = last.get(c.id);
      return { ...entry(c), last: l ? { body: l.body, created_at: l.created_at, mine: l.sender_id === user.id } : null };
    })
    .sort((a, b) => (b.last?.created_at ?? b.created_at).localeCompare(a.last?.created_at ?? a.created_at));

  return {
    incoming: rows.filter((c) => c.status === "pending" && c.addressee_id === user.id).map(entry),
    outgoing: rows.filter((c) => c.status === "pending" && c.requester_id === user.id).map(entry),
    chats,
  };
}

// ---------------------------------------------------------------- Chat

/** An open chat (accepted connection) with its latest 200 messages, oldest first; null if unavailable. */
export async function getChat({ supabase, user }: Ctx, connectionId: string): Promise<Chat | null> {
  if (!isUuid(connectionId)) return null;
  const { data: conn } = await supabase.from("connections").select("id, requester_id, addressee_id, status").eq("id", connectionId).maybeSingle();
  if (!conn || conn.status !== "accepted") return null;
  const otherId = conn.requester_id === user.id ? conn.addressee_id : conn.requester_id;
  const [{ data: other }, { data: messages }, { data: match }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url").eq("id", otherId).maybeSingle<PersonLite>(),
    supabase.from("messages").select(MESSAGE_COLUMNS).eq("connection_id", connectionId).order("created_at", { ascending: false }).limit(200).returns<ChatMessage[]>(),
    supabase.from("matches").select("score").eq("user_id", user.id).eq("other_id", otherId).maybeSingle(),
  ]);
  if (!other) return null;
  return { connectionId, me: user.id, other, score: match?.score ?? null, messages: (messages ?? []).reverse() };
}

/** Send a message; song links become playable preview cards. */
export async function sendMessage({ supabase, user }: Ctx, connectionId: string, body: string): Promise<SendMessageResult> {
  const slow = await overLimit(user.id, "message");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(connectionId)) return { ok: false, error: "Invalid chat." };
  const problem = checkMessage(body);
  if (problem) return { ok: false, error: problem };
  const text = body.trim();
  const preview = await buildPreview(text).catch(() => null);
  const { data, error } = await supabase
    .from("messages")
    .insert({ connection_id: connectionId, sender_id: user.id, body: text, preview })
    .select(MESSAGE_COLUMNS)
    .single<ChatMessage>();
  // RLS rejects the insert unless the connection is accepted and nobody is blocked.
  if (error || !data) return { ok: false, error: "You can't send messages in this chat." };
  const { data: conn } = await supabase.from("connections").select("requester_id, addressee_id").eq("id", connectionId).maybeSingle();
  if (conn) notify([conn.requester_id === user.id ? conn.addressee_id : conn.requester_id], { kind: "message", from: await displayName(user.id), connectionId, body: text });
  return { ok: true, message: data };
}

// ---------------------------------------------------------------- Safety

export async function block({ supabase, user }: Ctx, otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  if (otherId === user.id) return { ok: false, error: "You can't block yourself." };
  const { error } = await supabase.from("blocks").upsert({ blocker_id: user.id, blocked_id: otherId }, { ignoreDuplicates: true });
  if (error) return { ok: false, error: "Couldn't block this person." };
  await supabase.from("connections").update({ status: "blocked" }).or(pairFilter(user.id, otherId));
  // Remove the pair from each other's matches immediately.
  await createAdminClient()
    .from("matches")
    .delete()
    .or(`and(user_id.eq.${user.id},other_id.eq.${otherId}),and(user_id.eq.${otherId},other_id.eq.${user.id})`);
  return { ok: true };
}

export async function unblock({ supabase, user }: Ctx, otherId: string): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  const { error } = await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", otherId);
  if (error) return { ok: false, error: "Couldn't unblock this person." };

  // Undo what blocking did, unless they have also blocked us.
  const admin = createAdminClient();
  const { data: reverse } = await admin.from("blocks").select("blocker_id").eq("blocker_id", otherId).eq("blocked_id", user.id).maybeSingle();
  if (!reverse) {
    const { data: conn } = await admin.from("connections").select("id").eq("status", "blocked").or(pairFilter(user.id, otherId)).maybeSingle();
    if (conn) {
      // Reopen a chat that had history; otherwise clear it so either side can connect again.
      const { count } = await admin.from("messages").select("id", { count: "exact", head: true }).eq("connection_id", conn.id);
      if (count) await admin.from("connections").update({ status: "accepted" }).eq("id", conn.id);
      else await admin.from("connections").delete().eq("id", conn.id);
    }
    await recomputeForUser(user.id);
  }
  return { ok: true };
}

export async function report({ supabase, user }: Ctx, input: Partial<ReportInput>): Promise<ActionResult> {
  const slow = await overLimit(user.id, "report");
  if (slow) return { ok: false, error: slow };
  const otherId = String(input.otherId ?? "");
  if (!isUuid(otherId) || (input.connectionId && !isUuid(input.connectionId))) return { ok: false, error: "Invalid user." };
  if (!REPORT_REASONS.some((r) => r.id === input.reason)) return { ok: false, error: "Pick a reason." };
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    reported_id: otherId,
    reason: input.reason,
    details: typeof input.details === "string" ? input.details.slice(0, 1000) || null : null,
    connection_id: input.connectionId ?? null,
  });
  if (error) return { ok: false, error: "Couldn't send the report." };
  return { ok: true };
}
