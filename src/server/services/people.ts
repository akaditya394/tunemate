/**
 * Matches front page, discovery and member profiles. One implementation for the web and /api/v1.
 * Everything comes from real match rows and real playlists; nothing here invents people or scores.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { getTodaysDiscoveries, getTwin, markDiscovery } from "@/lib/discovery";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { loadConnectionMap, connectionState } from "@tunemate/core/connections";
import { utcDay } from "@tunemate/core/community/shared";
import { isUuid } from "@tunemate/core/validate";
import { memberDna, personalityLabel, sleeveArt } from "@tunemate/core/taste/summary";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import type { MatchDetails } from "@tunemate/core/taste/scoring";
import type { ActionResult, DeskItem, Member, MemberPlaylist, MemberTape, People, PeopleState, RankedMatch, TodaySong, MatchSort } from "@tunemate/core/api/people";
import type { Ctx } from "../context";
import { connect } from "./social";

interface MatchRow {
  other_id: string;
  score: number;
  details: MatchDetails;
  profiles: { id: string; display_name: string; avatar_url: string | null; bio: string | null; city: string | null; age: number | null };
}

export async function getPeople({ supabase, user }: Ctx, sort: MatchSort = "score"): Promise<People> {
  const nowIso = new Date().toISOString();
  const [{ data: me }, { data: taste }, { data: matches }, connections, requests, tapes, turns, issue, songsToday] = await Promise.all([
    supabase.from("profiles").select("discoverable, display_name").eq("id", user.id).single(),
    supabase.from("taste_profiles").select("public_profile, profile").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("matches")
      .select("other_id, score, details, profiles!matches_other_id_fkey!inner(id, display_name, avatar_url, bio, city, age)")
      .eq("user_id", user.id)
      .order("score", { ascending: false })
      .limit(50)
      .returns<MatchRow[]>(),
    loadConnectionMap(supabase, user.id),
    supabase.from("connections").select("id", { count: "exact", head: true }).eq("addressee_id", user.id).eq("status", "pending"),
    supabase.from("mixtape_recipients").select("mixtape_id", { count: "exact", head: true }).eq("recipient_id", user.id).is("seen_at", null),
    supabase.from("corpse_games").select("id", { count: "exact", head: true }).eq("current_user_id", user.id).eq("status", "active").gt("turn_deadline", nowIso),
    supabase.from("weekly_issues").select("issue_no").not("issue_no", "is", null).order("week_start", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("song_of_day").select("id", { count: "exact", head: true }).eq("day", utcDay()),
  ]);

  const hasTracks = ((taste?.public_profile as { trackCount?: number } | null)?.trackCount ?? 0) > 0;
  const state: PeopleState = !me?.discoverable ? "hidden" : !hasTracks ? "no_tracks" : !matches?.length ? "no_matches" : "active";
  const active = state === "active";
  const twinCard = active ? await getTwin(supabase, user.id) : null;
  const discoveries = active ? await getTodaysDiscoveries(supabase, user.id, { exclude: twinCard ? [twinCard.userId] : [] }).catch(() => []) : [];
  const profile = taste?.profile as TasteProfile | undefined;

  const desk: DeskItem[] = [];
  if (requests.count) desk.push({ kind: "requests", count: requests.count });
  if (turns.count) desk.push({ kind: "turn", count: turns.count });
  if (tapes.count) desk.push({ kind: "tapes", count: tapes.count });
  if (issue.data?.issue_no) desk.push({ kind: "weekly", count: issue.data.issue_no });
  if (songsToday.count) desk.push({ kind: "today", count: songsToday.count });

  const all = matches ?? [];
  // Rank stays the taste rank whatever the order on screen.
  const rankOf = new Map(all.map((m, i) => [m.other_id, i + 1]));
  const ranked = [...all].sort((a, b) =>
    sort === "artists"
      ? b.details.sharedArtistCount - a.details.sharedArtistCount || b.score - a.score
      : sort === "songs"
        ? b.details.sharedTrackCount - a.details.sharedTrackCount || b.score - a.score
        : b.score - a.score,
  );

  return {
    firstName: me?.display_name?.split(" ")[0] ?? "",
    personality: personalityLabel(profile),
    art: sleeveArt(profile),
    desk: desk.slice(0, 4),
    state,
    twin: twinCard ? { ...twinCard, connection: connectionState(connections.get(twinCard.userId), user.id) } : null,
    discoveries,
    sort,
    matches: active
      ? ranked.map(
          (m): RankedMatch => ({
            userId: m.other_id,
            displayName: m.profiles.display_name,
            avatarUrl: m.profiles.avatar_url,
            city: m.profiles.city,
            age: m.profiles.age,
            bio: m.profiles.bio,
            score: m.score,
            details: m.details,
            rank: rankOf.get(m.other_id) ?? 0,
            connection: connectionState(connections.get(m.other_id), user.id),
          }),
        )
      : [],
  };
}

/** "Interested" sends a connection request (accepting theirs if they asked first); "skip" rests them for 30 days. */
export async function actOnDiscovery(ctx: Ctx, otherId: string, action: "interested" | "skip"): Promise<ActionResult> {
  if (!isUuid(otherId)) return { ok: false, error: "Invalid user." };
  if (action === "interested") {
    const r = await connect(ctx, otherId);
    if (r.ok) await markDiscovery(ctx.user.id, otherId, "interested").catch(() => null);
    return r;
  }
  await markDiscovery(ctx.user.id, otherId, "skipped");
  return { ok: true };
}

/** A member's profile as the viewer may see it; null when hidden, blocked or nonexistent (they look the same). */
export async function getMember({ supabase, user }: Ctx, id: string): Promise<Member | null> {
  if (!isUuid(id) || id === user.id) return null;
  // RLS decides visibility. Explicit columns: email lives only in auth.users and is never exposed.
  const { data: profile } = await supabase.from("profiles").select("id, display_name, avatar_url, bio, city, age").eq("id", id).maybeSingle();
  if (!profile) return null;

  type ShelfRow = {
    mixtape_id: string;
    mixtapes: { id: string; title: string; theme: string; creator_id: string; mixtape_tracks: MemberTape["covers"] } | null;
  };
  const [{ data: match }, { data: playlists }, connections, { data: taste }, { data: shelf }, { data: todaySong }] = await Promise.all([
    supabase.from("matches").select("score, details").eq("user_id", user.id).eq("other_id", id).maybeSingle(),
    supabase
      .from("playlists")
      .select("id, platform, title, cover_url, track_count, created_at")
      .eq("user_id", id)
      .eq("hidden", false)
      .order("created_at", { ascending: false })
      .returns<MemberPlaylist[]>(),
    loadConnectionMap(supabase, user.id),
    // Only after RLS let us see the profile: their public DNA (built from visible playlists only).
    createAdminClient().from("taste_profiles").select("public_profile").eq("user_id", id).maybeSingle(),
    supabase
      .from("mixtape_recipients")
      .select("mixtape_id, mixtapes(id, title, theme, creator_id, mixtape_tracks(position, art_url, title, artist))")
      .eq("recipient_id", id)
      .eq("saved", true)
      .order("sent_at", { ascending: false })
      .limit(12)
      .returns<ShelfRow[]>(),
    supabase.from("song_of_day").select("track_id, title, artist, art_url, url, note").eq("user_id", id).eq("day", utcDay()).maybeSingle<TodaySong>(),
  ]);

  const tapes = (shelf ?? []).flatMap((s) => (s.mixtapes ? [s.mixtapes] : []));
  const authors = await loadAuthors(user.id, tapes.map((t) => t.creator_id));
  const connection = connectionState(connections.get(id), user.id);
  return {
    profile,
    match: match ? { score: match.score, details: match.details as MatchDetails } : null,
    connection,
    dna: memberDna(taste?.public_profile as TasteProfile | undefined),
    todaySong: todaySong ?? null,
    tapes: tapes.map((m) => ({
      id: m.id,
      title: m.title,
      theme: m.theme,
      creatorName: m.creator_id === user.id ? "you" : (authors.get(m.creator_id) ?? unknownAuthor(m.creator_id)).display_name,
      trackCount: m.mixtape_tracks.length,
      covers: [...m.mixtape_tracks].sort((a, b) => a.position - b.position),
    })),
    playlists: playlists ?? [],
    canSendTape: Boolean(match) || connection.kind === "connected",
  };
}
