/** music: shared by the website's server actions and /api/v1. Moved from src/app/actions/music.ts. */
import { overLimit } from "../rate-limit";
import { revalidatePath } from "next/cache";
import type { Ctx } from "../context";
import { recomputeForUser } from "@/lib/matching";
import { assertUuid } from "@tunemate/core/validate";
import { importAccountPlaylist, importPlaylistFromUrl } from "@/lib/music/ingest";
import { ProviderError } from "@tunemate/core/music/types";
import { deleteAccount, loadAccount, markSynced, type AccountPlatform } from "@/lib/music/accounts";
import { listMyYouTubePlaylists } from "@/lib/music/providers/youtube";
import { revokeYouTubeToken } from "@/lib/youtube/oauth";

import { MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import type { ImportOutcome, PickablePlaylist } from "@tunemate/core/api/v1";
const MAX_PER_IMPORT = 10;

type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; reconnect?: boolean };

function refreshPages() {
  revalidatePath("/playlists");
  revalidatePath("/taste");
  revalidatePath("/matches");
}

function platformOf(x: string): AccountPlatform {
  if (x !== "youtube") throw new Error("Unknown platform");
  return x;
}

function failure(e: unknown, fallback: string): { ok: false; error: string; reconnect?: boolean } {
  if (e instanceof ProviderError) return { ok: false, error: e.message, reconnect: e.code === "NEEDS_USER_AUTH" };
  console.error(fallback, e);
  return { ok: false, error: fallback };
}

// ---------------------------------------------------------------------------
// Connect / disconnect
// ---------------------------------------------------------------------------

export async function disconnectMusicAccount(ctx: Ctx, platformRaw: string): Promise<Result> {
  const { user } = ctx;
  const platform = platformOf(platformRaw);
  // Revoke at Google too, so the grant disappears from the user's Google account.
  const acct = await loadAccount(user.id, "youtube").catch(() => null);
  const token = acct?.tokens.refreshToken ?? acct?.tokens.accessToken;
  if (token) await revokeYouTubeToken(token);
  // Google's rules: what came from the account goes when the permission does. Pasted public links stay.
  const { error, count } = await ctx.supabase
    .from("playlists")
    .delete({ count: "exact" })
    .eq("user_id", user.id)
    .eq("platform", platform)
    .eq("source", "account");
  if (error) return { ok: false, error: "Couldn't disconnect. Please try again." };
  await deleteAccount(user.id, platform);
  if (count) await recomputeForUser(user.id);
  refreshPages();
  return { ok: true, message: count ? "Disconnected. Playlists from that account were removed; public ones you added by link stay." : "Disconnected." };
}

// ---------------------------------------------------------------------------
// Picking playlists from an account
// ---------------------------------------------------------------------------

export type { PickablePlaylist };

export async function listAccountPlaylists(ctx: Ctx, platformRaw: string): Promise<Result<PickablePlaylist[]>> {
  const { supabase, user } = ctx;
  const platform = platformOf(platformRaw);
  try {
    const items = (await listMyYouTubePlaylists(user.id)).map((p) => ({
      ...p,
      note: p.privacy === "private" ? "Private: only you'll see it, but it can still count" : null,
    }));
    const { data: existing } = await supabase.from("playlists").select("external_id").eq("user_id", user.id).eq("platform", platform);
    const have = new Set((existing ?? []).map((r) => r.external_id));
    return {
      ok: true,
      data: items.map((p) => ({ id: p.id, title: p.title, coverUrl: p.coverUrl, trackCount: p.trackCount, note: p.note, imported: have.has(p.id) })),
    };
  } catch (e) {
    return failure(e, "Couldn't load your playlists. Try again.");
  }
}

export type { ImportOutcome };

export async function importFromAccount(ctx: Ctx, platformRaw: string, ids: string[]): Promise<Result<ImportOutcome[]>> {
  const slow = await overLimit(ctx.user.id, "import");
  if (slow) return { ok: false, error: slow };
  const { supabase, user } = ctx;
  const platform = platformOf(platformRaw);
  const unique = [...new Set(ids)].filter((id) => typeof id === "string" && /^[A-Za-z0-9._-]{2,80}$/.test(id));
  if (!unique.length) return { ok: false, error: "Pick at least one playlist." };
  if (unique.length > MAX_PER_IMPORT) return { ok: false, error: `Import up to ${MAX_PER_IMPORT} playlists at a time.` };

  const { data: existing } = await supabase.from("playlists").select("external_id").eq("user_id", user.id);
  const have = new Set((existing ?? []).map((r) => r.external_id));
  const newOnes = unique.filter((id) => !have.has(id)).length;
  if ((existing?.length ?? 0) + newOnes > MAX_PLAYLISTS) {
    return { ok: false, error: `Your crate holds up to ${MAX_PLAYLISTS} playlists. Remove a few first.` };
  }

  const outcomes: ImportOutcome[] = [];
  for (const id of unique) {
    try {
      const playlistId = await importAccountPlaylist(user.id, platform, id);
      outcomes.push({ id, ok: true, playlistId });
    } catch (e) {
      const f = failure(e, "Something went wrong importing this playlist.");
      outcomes.push({ id, ok: false, message: f.error });
      if (f.reconnect) break; // every other import would fail the same way
    }
  }
  if (outcomes.some((o) => o.ok)) {
    await markSynced(user.id, platform);
    await recomputeForUser(user.id);
    refreshPages();
  }
  return { ok: true, data: outcomes };
}

/** Stop starting new playlists after this long, so a call ends well inside the 60-second limit. */
const REFRESH_BUDGET_MS = 35_000;

/**
 * Re-sync this platform's playlists (picked ones via the account, pasted ones via their link), oldest first.
 * A big crate takes several calls: each works until its time budget runs out and reports how many are
 * left. `since` is when the run began: playlists fetched after it are already done.
 */
export async function refreshPlatform(
  ctx: Ctx,
  platformRaw: string,
  since?: string,
): Promise<Result<{ refreshed: number; failed: number; remaining: number }>> {
  const slow = await overLimit(ctx.user.id, "import");
  if (slow) return { ok: false, error: slow };
  const { supabase, user } = ctx;
  const platform = platformOf(platformRaw);
  const runStart = since && !Number.isNaN(Date.parse(since)) ? new Date(since).toISOString() : new Date().toISOString();
  const { data: rows } = await supabase
    .from("playlists")
    .select("id, url, external_id, source")
    .eq("user_id", user.id)
    .eq("platform", platform)
    .lt("fetched_at", runStart)
    .order("fetched_at", { ascending: true });
  if (!rows?.length) return { ok: true, data: { refreshed: 0, failed: 0, remaining: 0 }, message: since ? "All refreshed." : "Nothing to refresh yet." };
  const started = Date.now();
  let refreshed = 0;
  let failed = 0;
  let attempted = 0;
  let lastError: string | null = null;
  for (const r of rows) {
    if (attempted > 0 && Date.now() - started > REFRESH_BUDGET_MS) break;
    attempted++;
    try {
      if (r.source === "account") await importAccountPlaylist(user.id, platform, r.external_id);
      else await importPlaylistFromUrl(user.id, r.url);
      refreshed++;
    } catch (e) {
      failed++;
      const f = failure(e, "Couldn't refresh a playlist.");
      lastError = f.error;
      if (f.reconnect) return { ok: false, error: f.error, reconnect: true };
    }
  }
  const remaining = rows.length - attempted;
  if (refreshed) {
    await markSynced(user.id, platform);
    await recomputeForUser(user.id);
    refreshPages();
  }
  return failed && !refreshed
    ? { ok: false, error: lastError ?? "Couldn't refresh your playlists." }
    : {
        ok: true,
        data: { refreshed, failed, remaining },
        message: failed ? `Refreshed ${refreshed}, ${failed} couldn't be reached.` : `Refreshed ${refreshed} playlist${refreshed === 1 ? "" : "s"}.`,
      };
}

// ---------------------------------------------------------------------------
// Analysis selection
// ---------------------------------------------------------------------------

export async function setIncludeInAnalysis(ctx: Ctx, playlistId: string, include: boolean): Promise<Result> {
  assertUuid(playlistId);
  const { supabase, user } = ctx;
  const { error } = await supabase
    .from("playlists")
    .update({ include_in_analysis: Boolean(include) })
    .eq("id", playlistId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't update the playlist." };
  await recomputeForUser(user.id);
  refreshPages();
  revalidatePath(`/playlists/${playlistId}`);
  return { ok: true };
}
