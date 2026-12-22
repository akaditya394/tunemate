import Link from "next/link";
import type { BackIssue, WeeklyIssueView } from "@tunemate/core/api/community";
import { formatWeek } from "@tunemate/core/weekly/shared";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { CommunityTabs } from "../CommunityTabs";
import { IssueView } from "./IssueView";

/** The issue view's props from the shared service result (authors arrive as a plain object). */
export function viewProps(v: WeeklyIssueView) {
  return { issue: v.issue, features: v.features, authors: new Map(Object.entries(v.authors)) };
}

export function WeeklyShell({ children, admin }: { children: React.ReactNode; admin?: boolean }) {
  return (
    <div className="space-y-8 animate-fade-up">
      <DiscoverHeader page="weekly"
        lines={["TuneMate","Weekly"]}
        standfirst="A new issue every Monday: last week's best songs, fights, finds and mixtapes, from what members really did."
      >
        {admin && (
          <Link href="/community/weekly?preview=1" className="mt-3 inline-block text-[15px] text-ink-muted hover:text-accent">
            Admin: proof of this week so far
          </Link>
        )}
      </DiscoverHeader>
      <CommunityTabs />
      {children}
    </div>
  );
}

export function BackIssues({ issues, current }: { issues: BackIssue[]; current: number | null }) {
  if (issues.length < 2) return null;
  return (
    <section className="space-y-3">
      <h2 className="display text-[38px] sm:text-[47px]">Back issues</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {issues.map((i) => (
          <li key={i.issue_no}>
            <Link
              href={`/community/weekly/${i.issue_no}`}
              aria-current={i.issue_no === current ? "page" : undefined}
              className={`flex items-baseline justify-between gap-3 border-t border-ink py-2.5 ${i.issue_no === current ? "text-accent" : "hover:text-accent"}`}
            >
              <span className="headline text-[28px]">Issue {i.issue_no}</span>
              <span className="text-[15px] opacity-80">{formatWeek(i.week_start, i.week_end)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export { IssueView };
