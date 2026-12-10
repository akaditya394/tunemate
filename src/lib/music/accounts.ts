/**
 * Connected music accounts (YouTube via Google OAuth).
 * Tokens are encrypted before storage and only ever read on the server; the client
 * only sees `AccountStatus` (no tokens).
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptJson, encryptJson, encryptionConfigured } from "@/lib/crypto";

export type AccountPlatform = "youtube";

export interface StoredTokens {
  accessToken: string;
  refreshToken?: string | null;
}

export interface AccountStatus {
  platform: AccountPlatform;
  /** Server has the credentials needed to offer this platform at all. */
  available: boolean;
  /** Why it's unavailable, in plain words, when it is. */
  unavailableReason?: string;
  connected: boolean;
  status: "connected" | "expired" | null;
  accountLabel: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
}

export function youtubeAccountsAvailable() {
  return Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET && encryptionConfigured());
}

export async function saveAccount(
  userId: string,
  platform: AccountPlatform,
  tokens: StoredTokens,
  opts: { expiresAt?: Date | null; scope?: string | null; accountLabel?: string | null },
) {
  const now = new Date().toISOString();
  const { error } = await createAdminClient()
    .from("music_accounts")
    .upsert({
      user_id: userId,
      platform,
      token_ciphertext: encryptJson(tokens),
      expires_at: opts.expiresAt?.toISOString() ?? null,
      scope: opts.scope ?? null,
      account_label: opts.accountLabel ?? null,
      status: "connected",
      connected_at: now,
      updated_at: now,
    });
  if (error) throw error;
}

export async function loadAccount(userId: string, platform: AccountPlatform) {
  const { data, error } = await createAdminClient()
    .from("music_accounts")
    .select("token_ciphertext, expires_at, status, account_label")
    .eq("user_id", userId)
    .eq("platform", platform)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  let tokens: StoredTokens;
  try {
    tokens = decryptJson<StoredTokens>(data.token_ciphertext);
  } catch {
    // Key rotated or data corrupt: treat as needing a reconnect.
    await markExpired(userId, platform);
    return null;
  }
  return { tokens, expiresAt: data.expires_at ? new Date(data.expires_at) : null, status: data.status as "connected" | "expired" };
}

export async function updateTokens(userId: string, platform: AccountPlatform, tokens: StoredTokens, expiresAt: Date | null) {
  await createAdminClient()
    .from("music_accounts")
    .update({ token_ciphertext: encryptJson(tokens), expires_at: expiresAt?.toISOString() ?? null, status: "connected", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("platform", platform);
}

export async function markExpired(userId: string, platform: AccountPlatform) {
  await createAdminClient()
    .from("music_accounts")
    .update({ status: "expired", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("platform", platform);
}

export async function markSynced(userId: string, platform: AccountPlatform) {
  await createAdminClient()
    .from("music_accounts")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("platform", platform);
}

export async function deleteAccount(userId: string, platform: AccountPlatform) {
  const { error } = await createAdminClient().from("music_accounts").delete().eq("user_id", userId).eq("platform", platform);
  if (error) throw error;
}

export async function accountStatuses(userId: string): Promise<AccountStatus[]> {
  const { data } = await createAdminClient()
    .from("music_accounts")
    .select("platform, status, account_label, connected_at, last_synced_at")
    .eq("user_id", userId);
  const rows = new Map((data ?? []).map((r) => [r.platform, r]));
  const make = (platform: AccountPlatform, available: boolean, unavailableReason: string): AccountStatus => {
    const r = rows.get(platform);
    return {
      platform,
      available,
      unavailableReason: available ? undefined : unavailableReason,
      connected: Boolean(r),
      status: (r?.status as AccountStatus["status"]) ?? null,
      accountLabel: r?.account_label ?? null,
      connectedAt: r?.connected_at ?? null,
      lastSyncedAt: r?.last_synced_at ?? null,
    };
  };
  return [
    make("youtube", youtubeAccountsAvailable(), "Account sign-in isn't switched on yet. Pasting playlist links works."),
  ];
}
