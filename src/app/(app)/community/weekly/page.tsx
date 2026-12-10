import { requireUser } from "@/lib/supabase/server";
import { getLatestWeekly } from "@/server/services/weekly";
import { EmptyState } from "@/components/EmptyState";
import { BackIssues, IssueView, WeeklyShell, viewProps } from "./shared-page";

export const metadata = { title: "TuneMate Weekly" };

const longDate = (day: string, month: "short" | "long") =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month, timeZone: "UTC" });

export default async function WeeklyPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const weekly = await getLatestWeekly(await requireUser(), { preview: (await searchParams).preview === "1" });
  const { current, isAdmin: admin } = weekly;

  if (weekly.preview && current) {
    return (
      <WeeklyShell admin>
        <p className="note-info">Proof of the week so far. Only admins see this; the real issue is printed on Monday.</p>
        <IssueView {...viewProps(current)} preview />
      </WeeklyShell>
    );
  }

  return (
    <WeeklyShell admin={admin}>
      {weekly.printFailed && <p className="note-err">This week&apos;s issue couldn&apos;t be printed just now. Try again in a minute.</p>}
      {current ? (
        <>
          {weekly.quietLastWeek && (
            <p className="note-info">Last week was too quiet for an issue. Here&apos;s the most recent one; the next comes out {longDate(weekly.nextIssueOn, "short")}.</p>
          )}
          <IssueView {...viewProps(current)} />
          <BackIssues issues={weekly.backIssues} current={current.issue.issue_no} />
        </>
      ) : (
        <EmptyState
          title="The presses are warming up"
          body={`No issue yet: there wasn't enough going on last week to print. The next one comes out ${longDate(weekly.nextIssueOn, "long")}, made from what people post this week.`}
          href="/community/today"
          cta="Post a Song of the Day"
          scribble="issue 00"
        />
      )}
    </WeeklyShell>
  );
}
