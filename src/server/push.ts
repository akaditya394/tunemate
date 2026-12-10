import { after } from "next/server";
import { overLimit } from "./rate-limit";
import { ServiceError } from "./context";
import { pushFor, PUSH_CHANNEL, type PushEvent } from "@tunemate/core/push";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Push notifications to members' phones, through Expo's push service (it delivers via Firebase on Android).
 * Sending runs after the response is sent and never throws: a push that fails must not fail the action.
 * EXPO_ACCESS_TOKEN is optional; it is only needed if "enhanced push security" is turned on for the project.
 */
const ENDPOINT = "https://exp.host/--/api/v2/push/send";
const BATCH = 100;

export function notify(userIds: string[], event: PushEvent): void {
  const ids = [...new Set(userIds)];
  if (!ids.length) return;
  const run = () => send(ids, event).catch((e) => console.error("[push]", e instanceof Error ? e.message : e));
  try {
    after(run);
  } catch {
    // Outside a request (scripts, tests): send without waiting.
    void run();
  }
}

type Ticket = { status: "ok"; id: string } | { status: "error"; message: string; details?: { error?: string } };

async function send(userIds: string[], event: PushEvent) {
  const admin = createAdminClient();
  const { data: rows } = await admin.from("push_tokens").select("token").in("user_id", userIds);
  const tokens = (rows ?? []).map((r) => r.token as string);
  if (!tokens.length) return;

  const m = pushFor(event);
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;

  const gone: string[] = [];
  for (let i = 0; i < tokens.length; i += BATCH) {
    const batch = tokens.slice(i, i + BATCH);
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(batch.map((to) => ({ to, title: m.title, body: m.body, data: { url: m.url }, channelId: PUSH_CHANNEL.id, sound: "default", priority: "high" }))),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Expo push service answered ${res.status}`);
    const { data } = (await res.json()) as { data: Ticket[] };
    data.forEach((t, j) => {
      if (t.status === "error" && t.details?.error === "DeviceNotRegistered") gone.push(batch[j]);
      else if (t.status === "error") console.error("[push]", t.message);
    });
  }
  // Uninstalled apps and revoked permissions: forget those devices.
  if (gone.length) await admin.from("push_tokens").delete().in("token", gone);
}

/** Remember this device for the signed-in member (moving it from whoever used it before). */
export async function registerPushToken(userId: string, token: string, platform: "android" | "ios") {
  const slow = await overLimit(userId, "pushToken");
  if (slow) throw new ServiceError(slow, 429, "rate_limited");
  const { error } = await createAdminClient()
    .from("push_tokens")
    .upsert({ token, user_id: userId, platform, last_seen_at: new Date().toISOString() }, { onConflict: "token" });
  return error ? { ok: false as const, error: "Couldn't turn on notifications for this device." } : { ok: true as const };
}

/** Stop pushing to this device (signing out). Only the owner's row can go. */
export async function removePushToken(userId: string, token: string) {
  await createAdminClient().from("push_tokens").delete().eq("token", token).eq("user_id", userId);
  return { ok: true as const };
}

/** A member's display name for notification text. */
export async function displayName(userId: string): Promise<string> {
  const { data } = await createAdminClient().from("profiles").select("display_name").eq("id", userId).maybeSingle();
  return (data?.display_name as string | undefined) || "Someone";
}
