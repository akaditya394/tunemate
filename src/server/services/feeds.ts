/**
 * Community reads: hub, Song of the Day, Hot Takes, 5-song Challenge. One implementation for the website's
 * pages and /api/v1. Rows come through the member's own client (RLS); author names via loadAuthors.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdmin, loadAuthors } from "@/lib/community/server";
import { utcDay } from "@tunemate/core/community/shared";
import { isUuid } from "@tunemate/core/validate";
import {
  challengeStats,
  parseDay,
  takeHeat,
  toAuthors,
  type ChallengeDetail,
  type Challenges,
  type ChallengeSummary,
  type CommunityHub,
  type SongsOfDay,
  type SotdPost,
  type Submission,
  type Take,
  type TakeComment,
  type Takes,
  type TakeSort,
  type TakeThread,
} from "@tunemate/core/api/community";
import type { Ctx } from "../context";

export async function getHub({ supabase, user }: Ctx): Promise<CommunityHub> {
  const today = utcDay();
  const nowIso = new Date().toISOString();
  const [inbox, sotd, mySotd, challenge, takes, takeCount, admin, bins, myTurns, issue] = await Promise.all([
    supabase.from("mixtape_recipients").select("seen_at").eq("recipient_id", user.id),
    supabase.from("song_of_day").select("id, title, artist, art_url").eq("day", today).order("created_at", { ascending: false }).limit(6),
    supabase.from("song_of_day").select("id").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase
      .from("challenges")
      .select("id, title, ends_at, challenge_submissions(count)")
      .lte("starts_at", nowIso)
      .gt("ends_at", nowIso)
      .order("ends_at")
      .limit(1)
      .returns<{ id: string; title: string; ends_at: string; challenge_submissions: { count: number }[] }[]>(),
    supabase.from("hot_takes").select("id, body, agree_count, disagree_count").order("created_at", { ascending: false }).limit(1),
    supabase.from("hot_takes").select("id", { head: true, count: "exact" }),
    isAdmin(supabase, user.id),
    supabase.from("bin_tracks").select("track_key", { head: true, count: "exact" }),
    supabase.from("corpse_games").select("id", { head: true, count: "exact" }).eq("current_user_id", user.id).eq("status", "active").gt("turn_deadline", nowIso),
    supabase.from("weekly_issues").select("issue_no, week_start").order("week_start", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const ch = challenge.data?.[0];
  const take = takes.data?.[0];
  const openReports = admin
    ? ((await supabase.from("content_reports").select("id", { head: true, count: "exact" }).eq("status", "open")).count ?? 0) +
      ((await createAdminClient().from("reports").select("id", { head: true, count: "exact" }).eq("status", "open")).count ?? 0)
    : null;
  return {
    weekly: issue.data ? { issue_no: issue.data.issue_no, week_start: issue.data.week_start } : null,
    mixtapes: { total: inbox.data?.length ?? 0, unseen: (inbox.data ?? []).filter((r) => !r.seen_at).length },
    songOfDay: { sharedToday: Boolean(mySotd.data), songs: sotd.data ?? [] },
    challenge: ch ? { id: ch.id, title: ch.title, ends_at: ch.ends_at, entries: ch.challenge_submissions[0]?.count ?? 0 } : null,
    latestTake: take ? { id: take.id, body: take.body, votes: take.agree_count + take.disagree_count } : null,
    takeCount: takeCount.count ?? 0,
    binCount: bins.count ?? 0,
    corpseTurns: myTurns.count ?? 0,
    openReports,
  };
}

const SOTD_SELECT =
  "id, user_id, day, track_id, title, artist, art_url, url, note, created_at, sotd_reactions(user_id, emoji), sotd_replies(id, user_id, track_id, title, artist, art_url, url, note, created_at)";

export async function getSongsOfDay({ supabase, user }: Ctx, rawDay?: unknown): Promise<SongsOfDay> {
  const today = utcDay();
  const day = parseDay(rawDay, today);
  const [{ data: posts }, { data: mineToday }, { data: recentDays }] = await Promise.all([
    supabase.from("song_of_day").select(SOTD_SELECT).eq("day", day).order("created_at", { ascending: false }).limit(100).returns<SotdPost[]>(),
    supabase.from("song_of_day").select("id").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase.from("song_of_day").select("day").gte("day", new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10)).order("day", { ascending: false }).limit(1000),
  ]);
  const dayCounts = new Map<string, number>();
  (recentDays ?? []).forEach((r) => dayCounts.set(r.day, (dayCounts.get(r.day) ?? 0) + 1));
  if (!dayCounts.has(today)) dayCounts.set(today, 0);
  const list = (posts ?? []).map((p) => ({ ...p, sotd_replies: [...p.sotd_replies].sort((a, b) => a.created_at.localeCompare(b.created_at)) }));
  const authors = await loadAuthors(user.id, list.flatMap((p) => [p.user_id, ...p.sotd_replies.map((r) => r.user_id)]));
  return {
    day,
    today,
    sharedToday: Boolean(mineToday),
    days: [...dayCounts.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14),
    posts: list,
    authors: toAuthors(authors),
  };
}

const TAKE_COLUMNS = "id, user_id, body, agree_count, disagree_count, comment_count, hidden, created_at";

export async function getTakes({ supabase, user }: Ctx, sort: TakeSort = "latest"): Promise<Takes> {
  const { data } = await supabase.from("hot_takes").select(TAKE_COLUMNS).order("created_at", { ascending: false }).limit(200).returns<Take[]>();
  const all = [...(data ?? [])];
  if (sort === "popular") {
    const now = Date.now();
    all.sort((a, b) => takeHeat(b, now) - takeHeat(a, now));
  }
  const takes = all.slice(0, 60);
  const { data: votes } = takes.length
    ? await supabase.from("hot_take_votes").select("take_id, agree").eq("user_id", user.id).in("take_id", takes.map((t) => t.id))
    : { data: [] as { take_id: string; agree: boolean }[] };
  const authors = await loadAuthors(user.id, takes.map((t) => t.user_id));
  return { sort, takes, myVotes: Object.fromEntries((votes ?? []).map((v) => [v.take_id, v.agree])), authors: toAuthors(authors) };
}

export async function getTake({ supabase, user }: Ctx, id: string): Promise<TakeThread | null> {
  if (!isUuid(id)) return null;
  const { data: take } = await supabase.from("hot_takes").select(TAKE_COLUMNS).eq("id", id).maybeSingle<Take>();
  if (!take) return null;
  const [{ data: comments }, { data: vote }] = await Promise.all([
    supabase.from("hot_take_comments").select("id, user_id, parent_id, body, hidden, created_at").eq("take_id", id).order("created_at").limit(500).returns<TakeComment[]>(),
    supabase.from("hot_take_votes").select("agree").eq("take_id", id).eq("user_id", user.id).maybeSingle(),
  ]);
  const list = comments ?? [];
  const authors = await loadAuthors(user.id, [take.user_id, ...list.map((c) => c.user_id)]);
  return { take, comments: list, myVote: vote ? vote.agree : null, authors: toAuthors(authors) };
}

type ChallengeRow = Omit<ChallengeSummary, "entries"> & { challenge_submissions: { count: number }[] };

export async function getChallenges({ supabase, user }: Ctx): Promise<Challenges> {
  const [{ data }, { data: mine }, admin] = await Promise.all([
    supabase
      .from("challenges")
      .select("id, title, description, starts_at, ends_at, challenge_submissions(count)")
      .order("starts_at", { ascending: false })
      .limit(200)
      .returns<ChallengeRow[]>(),
    supabase.from("challenge_submissions").select("challenge_id").eq("user_id", user.id),
    isAdmin(supabase, user.id),
  ]);
  const now = Date.now();
  const all: ChallengeSummary[] = (data ?? []).map(({ challenge_submissions, ...c }) => ({ ...c, entries: challenge_submissions[0]?.count ?? 0 }));
  const upcoming = all.filter((c) => Date.parse(c.starts_at) > now).reverse();
  return {
    active: all.filter((c) => Date.parse(c.starts_at) <= now && Date.parse(c.ends_at) > now).reverse(),
    // Upcoming prompts stay a surprise: members only learn when the next one opens.
    upcoming: admin ? upcoming : upcoming.slice(0, 1).map((c) => ({ ...c, title: null, description: null })),
    past: all.filter((c) => Date.parse(c.ends_at) <= now),
    entered: [...new Set((mine ?? []).map((m) => m.challenge_id))],
    entriesAllTime: all.reduce((s, c) => s + (Date.parse(c.starts_at) <= now ? c.entries : 0), 0),
    isAdmin: admin,
  };
}

export async function getChallenge({ supabase, user }: Ctx, id: string): Promise<ChallengeDetail | null> {
  if (!isUuid(id)) return null;
  const { data: c } = await supabase.from("challenges").select("id, title, description, starts_at, ends_at").eq("id", id).maybeSingle();
  if (!c) return null;
  const now = Date.now();
  if (Date.parse(c.starts_at) > now) return null; // upcoming prompts stay a surprise
  const { data } = await supabase
    .from("challenge_submissions")
    .select(
      "id, user_id, created_at, challenge_tracks(position, track_id, title, artist, art_url, url, note), submission_reactions(user_id, emoji), submission_comments(id, user_id, body, created_at)",
    )
    .eq("challenge_id", id)
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<Submission[]>();
  const subs = (data ?? [])
    .filter((s) => s.challenge_tracks.length > 0)
    .map((s) => ({
      ...s,
      challenge_tracks: [...s.challenge_tracks].sort((a, b) => a.position - b.position),
      submission_comments: [...s.submission_comments].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    }));
  const authors = await loadAuthors(user.id, subs.flatMap((s) => [s.user_id, ...s.submission_comments.map((x) => x.user_id)]));
  return {
    challenge: c,
    open: Date.parse(c.ends_at) > now,
    mine: subs.find((s) => s.user_id === user.id) ?? null,
    others: subs.filter((s) => s.user_id !== user.id),
    stats: challengeStats(subs),
    authors: toAuthors(authors),
  };
}
