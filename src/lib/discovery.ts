/**
 * Musical Twin and Today's Discoveries. Both read only real match rows (computed from real
 * playlists); nothing here invents people or scores.
 *
 * Twin: the single strongest match, shown only when it is genuinely strong
 *   (score >= TWIN_MIN_SCORE and >= TWIN_MIN_SHARED_ARTISTS shared artists).
 * Discoveries: 3–5 people a day, stable for the whole (UTC) day, never someone you're already
 *   connected/pending with, skipped in the last 30 days, or shown in the last 7 days.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Discovery, PersonCard } from "@tunemate/core/api/people";
import type { MatchDetails } from "@tunemate/core/taste/scoring";

export type { PersonCard };

export const TWIN_MIN_SCORE = 60;
export const TWIN_MIN_SHARED_ARTISTS = 2;
const DAILY_MAX = 5;
const DAILY_MIN_SCORE = 20;
const SKIP_COOLDOWN_DAYS = 30;
const SHOWN_COOLDOWN_DAYS = 7;

const MATCH_SELECT = "other_id, score, details, profiles!matches_other_id_fkey!inner(id, display_name, avatar_url, city, age, bio)";

/** A row of MATCH_SELECT. */
interface MatchRow {
  other_id: string;
  score: number;
  details: MatchDetails;
  profiles: { display_name: string; avatar_url: string | null; city: string | null; age: number | null; bio: string | null };
}

function toCard(row: MatchRow): PersonCard {
  return {
    userId: row.other_id,
    displayName: row.profiles.display_name,
    avatarUrl: row.profiles.avatar_url,
    city: row.profiles.city,
    age: row.profiles.age,
    bio: row.profiles.bio,
    score: row.score,
    details: row.details,
  };
}

export function today(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** The user's musical twin, or null when no match is strong enough to deserve the name. */
export async function getTwin(supabase: SupabaseClient, userId: string): Promise<PersonCard | null> {
  // RLS: matches are the user's own, and the inner join drops anyone whose profile they can't see.
  const { data } = await supabase
    .from("matches")
    .select(MATCH_SELECT)
    .eq("user_id", userId)
    .gte("score", TWIN_MIN_SCORE)
    .order("score", { ascending: false })
    .limit(5)
    .returns<MatchRow[]>();
  const best = (data ?? []).find((r) => (r.details?.sharedArtistCount ?? 0) >= TWIN_MIN_SHARED_ARTISTS);
  return best ? toCard(best) : null;
}

/** Today's 3–5 discoveries, picked once per day and remembered so a refresh doesn't reshuffle. */
export async function getTodaysDiscoveries(supabase: SupabaseClient, userId: string, opts: { exclude?: string[]; now?: Date } = {}): Promise<Discovery[]> {
  const now = opts.now ?? new Date();
  // The twin already has its own poster; don't spend a discovery slot on them.
  const exclude = new Set(opts.exclude ?? []);
  const admin = createAdminClient();
  const day = today(now);

  const { data: picks } = await admin.from("discovery_picks").select("other_id, day, status, shown_at, acted_at").eq("user_id", userId);
  const byOther = new Map((picks ?? []).map((p) => [p.other_id, p]));
  let todays = (picks ?? []).filter((p) => p.day === day);

  if (!todays.length) {
    const [{ data: candidates }, { data: conns }] = await Promise.all([
      supabase.from("matches").select("other_id, score").eq("user_id", userId).gte("score", DAILY_MIN_SCORE).order("score", { ascending: false }).limit(60),
      supabase.from("connections").select("requester_id, addressee_id").or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
    ]);
    const connected = new Set((conns ?? []).map((c) => (c.requester_id === userId ? c.addressee_id : c.requester_id)));
    const ms = (days: number) => now.getTime() - days * 86400_000;
    const chosen = (candidates ?? [])
      .filter((c) => {
        if (connected.has(c.other_id) || exclude.has(c.other_id)) return false;
        const prev = byOther.get(c.other_id);
        if (!prev) return true;
        if (prev.status === "interested") return false;
        if (prev.status === "skipped" && new Date(prev.acted_at ?? prev.shown_at).getTime() > ms(SKIP_COOLDOWN_DAYS)) return false;
        return new Date(prev.shown_at).getTime() <= ms(SHOWN_COOLDOWN_DAYS);
      })
      .slice(0, DAILY_MAX);
    if (chosen.length) {
      const shownAt = now.toISOString();
      const rows = chosen.map((c) => ({ user_id: userId, other_id: c.other_id, day, status: "shown", shown_at: shownAt, acted_at: null }));
      const { error } = await admin.from("discovery_picks").upsert(rows, { onConflict: "user_id,other_id" });
      if (error) throw error;
      todays = rows;
    }
  }

  const ids = todays.map((p) => p.other_id).filter((id) => !exclude.has(id));
  if (!ids.length) return [];
  const { data: rows } = await supabase.from("matches").select(MATCH_SELECT).eq("user_id", userId).in("other_id", ids).returns<MatchRow[]>();
  const status = new Map(todays.map((p) => [p.other_id, p.status as "shown" | "interested" | "skipped"]));
  return (rows ?? [])
    .map((r) => ({ ...toCard(r), status: status.get(r.other_id) ?? "shown" }))
    .sort((a, b) => b.score - a.score);
}

export async function markDiscovery(userId: string, otherId: string, status: "interested" | "skipped") {
  const { error } = await createAdminClient()
    .from("discovery_picks")
    .update({ status, acted_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("other_id", otherId);
  if (error) throw error;
}
