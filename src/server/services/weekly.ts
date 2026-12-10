/** TuneMate Weekly reads, shared by the website and /api/v1. */
import { isAdmin, loadAuthors } from "@/lib/community/server";
import { ensureLatestIssue, loadFeatures, previewThisWeek, toIssue, visibleFeatures, type Feature } from "@/lib/weekly/server";
import { addDays, lastCompleteWeek, weekStartOf } from "@tunemate/core/weekly/shared";
import { toAuthors, type BackIssue, type Weekly, type WeeklyIssueView } from "@tunemate/core/api/community";
import type { Ctx } from "../context";

export const ISSUE_COLUMNS = "id, issue_no, week_start, week_end, quiet, stats, published_at";

/** An issue with only the features this reader may still see (deleted, hidden, reported or blocked drop out). */
async function issueView({ supabase, user }: Ctx, row: Parameters<typeof toIssue>[0], features?: Feature[]): Promise<WeeklyIssueView> {
  const issue = toIssue(row);
  const all = features ?? (issue.id ? await loadFeatures(supabase, issue.id) : []);
  const shown = await visibleFeatures(supabase, all);
  const authors = await loadAuthors(user.id, shown.map((f) => f.author_id ?? ""));
  return { issue, features: shown, authors: toAuthors(authors) };
}

async function backIssues(ctx: Ctx): Promise<BackIssue[]> {
  const { data } = await ctx.supabase.from("weekly_issues").select("issue_no, week_start, week_end").order("week_start", { ascending: false }).limit(60).returns<BackIssue[]>();
  return data ?? [];
}

const nextIssueOn = () => addDays(weekStartOf(new Date()), 7);

/** The latest issue. No scheduler: the first read on or after Monday prints last week's issue (once). */
export async function getLatestWeekly(ctx: Ctx, opts: { preview?: boolean } = {}): Promise<Weekly> {
  const admin = await isAdmin(ctx.supabase, ctx.user.id);
  const base = { nextIssueOn: nextIssueOn(), isAdmin: admin };

  // Admins can proof the week in progress. Built live, never stored or shown to anyone else.
  if (opts.preview && admin) {
    const { issue, features } = await previewThisWeek();
    return { ...base, current: await issueView(ctx, issue, features), backIssues: [], quietLastWeek: false, printFailed: false, preview: true };
  }

  let printFailed = false;
  try {
    await ensureLatestIssue();
  } catch (e) {
    console.error("weekly issue failed", e);
    printFailed = true;
  }
  const { data: issues } = await ctx.supabase.from("weekly_issues").select(ISSUE_COLUMNS).order("week_start", { ascending: false }).limit(60);
  const latest = issues?.[0];
  return {
    ...base,
    current: latest ? await issueView(ctx, latest) : null,
    backIssues: (issues ?? []).map((i) => ({ issue_no: i.issue_no, week_start: i.week_start, week_end: i.week_end })),
    quietLastWeek: Boolean(latest && latest.week_start !== lastCompleteWeek().start),
    printFailed,
    preview: false,
  };
}

/** A back issue by number; null when it doesn't exist. */
export async function getWeeklyIssue(ctx: Ctx, no: number): Promise<Weekly | null> {
  if (!Number.isInteger(no) || no < 1 || no > 100000) return null;
  const [{ data: row }, back, admin] = await Promise.all([
    ctx.supabase.from("weekly_issues").select(ISSUE_COLUMNS).eq("issue_no", no).maybeSingle(),
    backIssues(ctx),
    isAdmin(ctx.supabase, ctx.user.id),
  ]);
  if (!row) return null;
  return { current: await issueView(ctx, row), backIssues: back, quietLastWeek: false, nextIssueOn: nextIssueOn(), printFailed: false, preview: false, isAdmin: admin };
}
