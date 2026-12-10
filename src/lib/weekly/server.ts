/**
 * TuneMate Weekly, server side. Never import from client components (uses the service-role client).
 *
 * An issue is built from real activity in one Monday–Sunday (UTC) week and stored once. Only
 * community-public things are featured (Song of the Day, hot takes, challenge entries, open
 * Exquisite Corpse games, mixtapes a recipient saved to a public shelf, and anonymous Dusty Bins
 * finds). Every featured item is re-checked each time the issue is read, with the reader's own
 * permissions, so deleted, hidden, reported or blocked content drops out of old issues too.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { genreFamily } from "@tunemate/core/music/normalize";
import type { SongSnap } from "@tunemate/core/community/shared";
import { EMPTY_STATS, addDays, lastCompleteWeek, mostDivisive, type WeeklySection, type WeeklyStats } from "@tunemate/core/weekly/shared";

type Admin = ReturnType<typeof createAdminClient>;

export interface Feature {
  section: WeeklySection;
  rank: number;
  target_type: "song_of_day" | "hot_take" | "bin" | "mixtape" | "challenge_submission" | "corpse";
  target_id: string;
  author_id: string | null;
  reason: string | null;
  snapshot: Record<string, unknown>;
}

export interface Issue {
  id: string | null;
  issue_no: number | null;
  week_start: string;
  week_end: string;
  quiet: boolean;
  stats: WeeklyStats;
  published_at: string | null;
}

const REPORTED_STATUSES = ["open", "actioned"];
const song = (r: { track_id: string | null; title: string; artist: string; art_url: string | null; url: string | null }): SongSnap => ({
  track_id: r.track_id,
  title: r.title,
  artist: r.artist,
  art_url: r.art_url,
  url: r.url,
});
const countBy = <T,>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return m;
};

async function reportedSet(admin: Admin): Promise<Set<string>> {
  const { data } = await admin.from("content_reports").select("target_type, target_id").in("status", REPORTED_STATUSES).limit(5000);
  return new Set((data ?? []).map((r) => `${r.target_type}:${r.target_id}`));
}

/** Builds one week's issue from real activity. Nothing is invented: an empty section is simply left out. */
export async function buildIssue(start: string, end: string): Promise<{ stats: WeeklyStats; features: Feature[]; quiet: boolean }> {
  const admin = createAdminClient();
  const from = `${start}T00:00:00Z`;
  const to = `${end}T00:00:00Z`;
  const reported = await reportedSet(admin);
  const ok = (type: string, id: string) => !reported.has(`${type}:${id}`);
  const features: Feature[] = [];

  const [sotd, takes, votes, comments, mixtapes, binActs, games, endedChallenges] = await Promise.all([
    admin.from("song_of_day").select("id, user_id, track_id, title, artist, art_url, url, note, created_at").gte("day", start).lt("day", end).limit(2000),
    admin.from("hot_takes").select("id, user_id, body, agree_count, disagree_count, comment_count, created_at").eq("hidden", false).gte("created_at", from).lt("created_at", to).limit(2000),
    admin.from("hot_take_votes").select("user_id").gte("created_at", from).lt("created_at", to).limit(5000),
    admin.from("hot_take_comments").select("user_id").eq("hidden", false).gte("created_at", from).lt("created_at", to).limit(5000),
    admin.from("mixtapes").select("id, creator_id, title, theme, created_at").gte("created_at", from).lt("created_at", to).limit(2000),
    admin.from("bin_history").select("user_id, track_key, title, artist, art_url, url").or("saved.eq.true,interesting.eq.true").gte("acted_at", from).lt("acted_at", to).limit(5000),
    admin.from("corpse_games").select("id, theme, completed_at").eq("mode", "open").eq("status", "complete").gte("completed_at", from).lt("completed_at", to).limit(50),
    admin.from("challenges").select("id, title").gte("ends_at", from).lt("ends_at", to).limit(20),
  ]);

  // ---------------------------------------------------------------- Song of the Week
  const posts = (sotd.data ?? []).filter((p) => ok("song_of_day", p.id));
  const postIds = posts.map((p) => p.id);
  const [{ data: reacts }, { data: replies }] = postIds.length
    ? await Promise.all([
        admin.from("sotd_reactions").select("post_id").in("post_id", postIds),
        admin.from("sotd_replies").select("post_id, user_id, track_id").in("post_id", postIds),
      ])
    : [{ data: [] }, { data: [] }];
  const reactN = countBy(reacts ?? [], (r) => r.post_id);
  const replyN = countBy(replies ?? [], (r) => r.post_id);
  const engagement = (id: string) => (reactN.get(id) ?? 0) + 2 * (replyN.get(id) ?? 0);
  const rankedPosts = [...posts].sort((a, b) => engagement(b.id) - engagement(a.id) || a.created_at.localeCompare(b.created_at));
  const sotw = rankedPosts.find((p) => engagement(p.id) > 0);
  if (sotw) {
    features.push({
      section: "song_of_week",
      rank: 0,
      target_type: "song_of_day",
      target_id: sotw.id,
      author_id: sotw.user_id,
      reason: null,
      snapshot: { song: song(sotw), note: sotw.note, reactions: reactN.get(sotw.id) ?? 0, replies: replyN.get(sotw.id) ?? 0 },
    });
  }

  // ---------------------------------------------------------------- Most divisive take
  const cleanTakes = (takes.data ?? []).filter((t) => ok("hot_take", t.id));
  const divisive = mostDivisive(cleanTakes);
  if (divisive) {
    features.push({
      section: "divisive_take",
      rank: 0,
      target_type: "hot_take",
      target_id: divisive.id,
      author_id: divisive.user_id,
      reason: null,
      snapshot: { body: divisive.body, agree: divisive.agree_count, disagree: divisive.disagree_count, comments: divisive.comment_count },
    });
  }

  // ---------------------------------------------------------------- Underground discoveries (anonymous)
  const digs = new Map<string, { row: NonNullable<typeof binActs.data>[number]; users: Set<string> }>();
  for (const r of binActs.data ?? []) {
    const d = digs.get(r.track_key) ?? { row: r, users: new Set<string>() };
    d.users.add(r.user_id);
    digs.set(r.track_key, d);
  }
  const topDigs = [...digs.values()].sort((a, b) => b.users.size - a.users.size || a.row.title.localeCompare(b.row.title)).slice(0, 4);
  const { data: binInfo } = topDigs.length
    ? await admin.from("bin_tracks").select("track_key, category, release_year, genre").in("track_key", topDigs.map((d) => d.row.track_key))
    : { data: [] };
  const info = new Map((binInfo ?? []).map((b) => [b.track_key, b]));
  topDigs.forEach((d, i) =>
    features.push({
      section: "underground",
      rank: i,
      target_type: "bin",
      target_id: d.row.track_key,
      author_id: null,
      reason: null,
      snapshot: {
        song: song({ track_id: null, ...d.row }),
        diggers: d.users.size,
        category: info.get(d.row.track_key)?.category ?? null,
        year: info.get(d.row.track_key)?.release_year ?? null,
        genre: info.get(d.row.track_key)?.genre ?? null,
      },
    }),
  );

  // ---------------------------------------------------------------- Community mixtapes (public shelf only)
  const tapeIds = (mixtapes.data ?? []).map((m) => m.id);
  const [{ data: shelved }, { data: tapeTracks }, { data: tapeReacts }] = tapeIds.length
    ? await Promise.all([
        admin.from("mixtape_recipients").select("mixtape_id, recipient_id, profiles!inner(discoverable)").in("mixtape_id", tapeIds).eq("saved", true).eq("profiles.discoverable", true),
        admin.from("mixtape_tracks").select("mixtape_id, track_id").in("mixtape_id", tapeIds),
        admin.from("mixtape_reactions").select("mixtape_id").in("mixtape_id", tapeIds),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const saves = countBy(shelved ?? [], (s) => s.mixtape_id);
  const tapeReactN = countBy(tapeReacts ?? [], (r) => r.mixtape_id);
  const trackN = countBy(tapeTracks ?? [], (t) => t.mixtape_id);
  (mixtapes.data ?? [])
    .filter((m) => saves.has(m.id))
    .sort((a, b) => (tapeReactN.get(b.id) ?? 0) + (saves.get(b.id) ?? 0) - ((tapeReactN.get(a.id) ?? 0) + (saves.get(a.id) ?? 0)))
    .slice(0, 3)
    .forEach((m, i) =>
      features.push({
        section: "mixtapes",
        rank: i,
        target_type: "mixtape",
        target_id: m.id,
        author_id: m.creator_id,
        reason: null,
        snapshot: { title: m.title, theme: m.theme, tracks: trackN.get(m.id) ?? 0, reactions: tapeReactN.get(m.id) ?? 0, saves: saves.get(m.id) ?? 0 },
      }),
    );

  // ---------------------------------------------------------------- Challenge highlights (challenges that closed this week)
  const challengeIds = (endedChallenges.data ?? []).map((c) => c.id);
  const { data: subs } = challengeIds.length
    ? await admin.from("challenge_submissions").select("id, challenge_id, user_id, created_at").in("challenge_id", challengeIds).eq("hidden", false)
    : { data: [] };
  const cleanSubs = (subs ?? []).filter((s) => ok("challenge_submission", s.id));
  const { data: subReacts } = cleanSubs.length ? await admin.from("submission_reactions").select("submission_id").in("submission_id", cleanSubs.map((s) => s.id)) : { data: [] };
  const subReactN = countBy(subReacts ?? [], (r) => r.submission_id);
  let rank = 0;
  for (const c of endedChallenges.data ?? []) {
    const best = cleanSubs
      .filter((s) => s.challenge_id === c.id)
      .sort((a, b) => (subReactN.get(b.id) ?? 0) - (subReactN.get(a.id) ?? 0) || a.created_at.localeCompare(b.created_at))[0];
    if (!best || !(subReactN.get(best.id) ?? 0)) continue;
    const { data: picks } = await admin.from("challenge_tracks").select("track_id, title, artist, art_url, url").eq("submission_id", best.id).order("position").limit(5);
    features.push({
      section: "challenge",
      rank: rank++,
      target_type: "challenge_submission",
      target_id: best.id,
      author_id: best.user_id,
      reason: null,
      snapshot: { challenge: c.title, challenge_id: c.id, songs: (picks ?? []).map(song), reactions: subReactN.get(best.id) ?? 0, entries: cleanSubs.filter((s) => s.challenge_id === c.id).length },
    });
    if (rank >= 2) break;
  }

  // ---------------------------------------------------------------- Open Exquisite Corpse games revealed this week
  for (const [i, g] of (games.data ?? []).slice(0, 2).entries()) {
    const { data: turns } = await admin.from("corpse_turns").select("user_id, title, artist").eq("game_id", g.id).order("position");
    features.push({
      section: "corpse",
      rank: i,
      target_type: "corpse",
      target_id: g.id,
      author_id: null,
      reason: null,
      snapshot: {
        theme: g.theme,
        songs: (turns ?? []).slice(0, 3).map((t) => `${t.title} — ${t.artist}`),
        length: turns?.length ?? 0,
        contributors: new Set((turns ?? []).map((t) => t.user_id).filter(Boolean)).size,
      },
    });
  }

  // ---------------------------------------------------------------- Desk picks (rule-based, reason shown)
  const talked = [...cleanTakes].filter((t) => t.id !== divisive?.id && t.comment_count >= 2).sort((a, b) => b.comment_count - a.comment_count)[0];
  if (talked) {
    features.push({
      section: "desk_pick",
      rank: 0,
      target_type: "hot_take",
      target_id: talked.id,
      author_id: talked.user_id,
      reason: `Most argued-over take: ${talked.comment_count} replies.`,
      snapshot: { kind: "take", body: talked.body, agree: talked.agree_count, disagree: talked.disagree_count, comments: talked.comment_count },
    });
  }
  const answered = [...posts].filter((p) => p.id !== sotw?.id && (replyN.get(p.id) ?? 0) >= 1).sort((a, b) => (replyN.get(b.id) ?? 0) - (replyN.get(a.id) ?? 0))[0];
  if (answered) {
    const n = replyN.get(answered.id) ?? 0;
    features.push({
      section: "desk_pick",
      rank: 1,
      target_type: "song_of_day",
      target_id: answered.id,
      author_id: answered.user_id,
      reason: `Got the most songs sent back: ${n} ${n === 1 ? "reply" : "replies"}.`,
      snapshot: { kind: "song", song: song(answered), note: answered.note },
    });
  }

  // ---------------------------------------------------------------- Stats (counts only, nobody named)
  const subsThisWeek = await admin.from("challenge_submissions").select("id, user_id").gte("created_at", from).lt("created_at", to).limit(5000);
  const subIdsWeek = (subsThisWeek.data ?? []).map((s) => s.id);
  const [{ data: weekChallengeTracks }, { data: weekTurns }, { data: weekTapeTracks }] = await Promise.all([
    subIdsWeek.length ? admin.from("challenge_tracks").select("track_id").in("submission_id", subIdsWeek) : { data: [] },
    admin.from("corpse_turns").select("user_id, track_id").gte("created_at", from).lt("created_at", to).limit(5000),
    tapeIds.length ? admin.from("mixtape_tracks").select("track_id").in("mixtape_id", tapeIds) : { data: [] },
  ]);
  const shared = [
    ...(sotd.data ?? []).map((p) => p.track_id),
    ...(replies ?? []).map((r) => r.track_id),
    ...(weekChallengeTracks ?? []).map((t) => t.track_id),
    ...(weekTurns ?? []).map((t) => t.track_id),
    ...(weekTapeTracks ?? []).map((t) => t.track_id),
  ];
  const trackIds = [...new Set(shared.filter((x): x is string => Boolean(x)))];
  const families = new Map<string, number>();
  for (let i = 0; i < trackIds.length; i += 150) {
    const { data } = await admin.from("tracks").select("genres").in("id", trackIds.slice(i, i + 150));
    for (const t of data ?? []) {
      const f = (t.genres ?? []).map(genreFamily).find(Boolean);
      if (f) families.set(f, (families.get(f) ?? 0) + 1);
    }
  }
  const contributors = new Set<string>([
    ...(sotd.data ?? []).map((p) => p.user_id),
    ...(replies ?? []).map((r) => r.user_id),
    ...(takes.data ?? []).map((t) => t.user_id),
    ...(votes.data ?? []).map((v) => v.user_id),
    ...(comments.data ?? []).map((c) => c.user_id),
    ...(mixtapes.data ?? []).map((m) => m.creator_id),
    ...(subsThisWeek.data ?? []).map((s) => s.user_id),
    ...(weekTurns ?? []).map((t) => t.user_id ?? ""),
    ...(binActs.data ?? []).map((b) => b.user_id),
  ]);
  contributors.delete("");
  const stats: WeeklyStats = {
    songsShared: shared.length,
    mixtapesCreated: (mixtapes.data ?? []).length,
    newDiscoveries: (binActs.data ?? []).length,
    activeContributors: contributors.size,
    topGenres: [...families].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count })),
  };
  return { stats, features, quiet: !features.length && stats.activeContributors === 0 };
}

/**
 * Publishes last week's issue if it isn't out yet. Safe to call on every visit: the database
 * function locks and checks, so two visitors at once still make one issue.
 */
export async function ensureLatestIssue(now = new Date()): Promise<void> {
  const admin = createAdminClient();
  const { start, end } = lastCompleteWeek(now);
  const { data: existing } = await admin.from("weekly_issues").select("id").eq("week_start", start).maybeSingle();
  if (existing) return;
  const { stats, features, quiet } = await buildIssue(start, end);
  const { error } = await admin.rpc("weekly_publish", { p_week_start: start, p_week_end: end, p_quiet: quiet, p_stats: stats, p_features: features });
  if (error) throw error;
}

export async function loadFeatures(supabase: SupabaseClient, issueId: string): Promise<Feature[]> {
  const { data } = await supabase.from("weekly_features").select("section, rank, target_type, target_id, author_id, reason, snapshot").eq("issue_id", issueId).order("section").order("rank");
  return (data ?? []) as Feature[];
}

/**
 * Drops anything the reader shouldn't see any more: deleted, hidden, reported, or by someone
 * they've blocked (or who blocked them), and mixtapes no longer on a shelf they can see.
 * Uses the reader's own session, so row level security makes the call.
 */
export async function visibleFeatures(supabase: SupabaseClient, features: Feature[]): Promise<Feature[]> {
  const ids = (type: Feature["target_type"]) => features.filter((f) => f.target_type === type).map((f) => f.target_id);
  const q = async (table: string, list: string[], where?: [string, string | boolean]) => {
    if (!list.length) return new Set<string>();
    const base = supabase.from(table).select("id").in("id", list);
    const { data } = await (where ? base.eq(where[0], where[1]) : base);
    return new Set((data ?? []).map((r: { id: string }) => r.id));
  };
  const reportable = features.filter((f) => ["song_of_day", "hot_take", "challenge_submission"].includes(f.target_type)).map((f) => f.target_id);
  const [sotd, takes, subs, tapes, games, reports] = await Promise.all([
    q("song_of_day", ids("song_of_day")),
    q("hot_takes", ids("hot_take"), ["hidden", false]),
    q("challenge_submissions", ids("challenge_submission"), ["hidden", false]),
    q("mixtapes", ids("mixtape")),
    q("corpse_games", ids("corpse"), ["status", "complete"]),
    reportable.length
      ? createAdminClient().from("content_reports").select("target_type, target_id").in("target_id", reportable).in("status", REPORTED_STATUSES)
      : Promise.resolve({ data: [] as { target_type: string; target_id: string }[] }),
  ]);
  const reported = new Set((reports.data ?? []).map((r) => `${r.target_type}:${r.target_id}`));
  const alive: Record<Feature["target_type"], Set<string> | null> = {
    song_of_day: sotd,
    hot_take: takes,
    challenge_submission: subs,
    mixtape: tapes,
    corpse: games,
    bin: null, // anonymous and owner-free; nothing to re-check
  };
  return features.filter((f) => (alive[f.target_type] === null || alive[f.target_type]!.has(f.target_id)) && !reported.has(`${f.target_type}:${f.target_id}`));
}

export const toIssue = (r: Partial<Issue> & { week_start: string; week_end: string }): Issue => ({
  id: r.id ?? null,
  issue_no: r.issue_no ?? null,
  week_start: r.week_start,
  week_end: r.week_end,
  quiet: r.quiet ?? false,
  stats: { ...EMPTY_STATS, ...(r.stats ?? {}) },
  published_at: r.published_at ?? null,
});

/** Admin-only preview of the week in progress (computed live, never stored). */
export async function previewThisWeek(now = new Date()): Promise<{ issue: Issue; features: Feature[] }> {
  const { end: start } = lastCompleteWeek(now);
  const built = await buildIssue(start, addDays(start, 7));
  return { issue: toIssue({ week_start: start, week_end: addDays(start, 7), stats: built.stats, quiet: built.quiet }), features: built.features };
}
