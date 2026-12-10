import { requireUser } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/community/server";
import { ensureLatestIssue, previewThisWeek } from "@/lib/weekly/server";
import { addDays, lastCompleteWeek, weekStartOf } from "@tunemate/core/weekly/shared";
import { EmptyState } from "@/components/EmptyState";
import { BackIssues, ISSUE_COLUMNS, IssueView, WeeklyShell, issueModel } from "./shared-page";

export const metadata = { title: "TuneMate Weekly" };

export default async function WeeklyPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const { supabase, user } = await requireUser();
  const admin = await isAdmin(supabase, user.id);

  // Admins can proof the week in progress. Built live, never stored or shown to anyone else.
  if ((await searchParams).preview === "1" && admin) {
    const { issue, features } = await previewThisWeek();
    const model = await issueModel(supabase, user.id, issue, features);
    return (
      <WeeklyShell admin>
        <p className="note-info">Proof of the week so far. Only admins see this; the real issue is printed on Monday.</p>
        <IssueView {...model} preview />
      </WeeklyShell>
    );
  }

  // No scheduler: the first visit on or after Monday prints last week's issue (once, however many visit at once).
  let failed = false;
  try {
    await ensureLatestIssue();
  } catch (e) {
    console.error("weekly issue failed", e);
    failed = true;
  }
  const { data: issues } = await supabase.from("weekly_issues").select(ISSUE_COLUMNS).order("week_start", { ascending: false }).limit(60);
  const latest = issues?.[0];
  const nextMonday = addDays(weekStartOf(new Date()), 7);
  const lastWeek = lastCompleteWeek();
  const quietLastWeek = latest && latest.week_start !== lastWeek.start;

  return (
    <WeeklyShell admin={admin}>
      {failed && <p className="note-err">This week&apos;s issue couldn&apos;t be printed just now. Try again in a minute.</p>}
      {latest ? (
        <>
          {quietLastWeek && (
            <p className="note-info">Last week was too quiet for an issue. Here&apos;s the most recent one; the next comes out {new Date(`${nextMonday}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}.</p>
          )}
          <IssueView {...await issueModel(supabase, user.id, latest)} />
          <BackIssues issues={issues ?? []} current={latest.issue_no} />
        </>
      ) : (
        <EmptyState
          title="The presses are warming up"
          body={`No issue yet: there wasn't enough going on last week to print. The next one comes out ${new Date(`${nextMonday}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}, made from what people post this week.`}
          href="/community/today"
          cta="Post a Song of the Day"
          scribble="issue 00"
        />
      )}
    </WeeklyShell>
  );
}
