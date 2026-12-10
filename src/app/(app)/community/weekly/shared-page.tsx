import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAuthors } from "@/lib/community/server";
import { loadFeatures, toIssue, visibleFeatures, type Feature, type Issue } from "@/lib/weekly/server";
import { formatWeek } from "@tunemate/core/weekly/shared";
import { PageHeader } from "@/components/PageHeader";
import { CommunityTabs } from "../CommunityTabs";
import { IssueView } from "./IssueView";

export const ISSUE_COLUMNS = "id, issue_no, week_start, week_end, quiet, stats, published_at";

export async function issueModel(supabase: SupabaseClient, viewerId: string, row: Parameters<typeof toIssue>[0], features?: Feature[]) {
  const issue = toIssue(row);
  const all = features ?? (issue.id ? await loadFeatures(supabase, issue.id) : []);
  const shown = await visibleFeatures(supabase, all);
  const authors = await loadAuthors(viewerId, shown.map((f) => f.author_id ?? ""));
  return { issue, features: shown, authors };
}

export function WeeklyShell({ children, admin }: { children: React.ReactNode; admin?: boolean }) {
  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · TuneMate Weekly"
        title={
          <>
            Hot off the <span className="text-riso-red">press</span>
          </>
        }
        standfirst="A new issue every Monday: last week's best songs, fights, finds and tapes, from what members really did."
        scribble="read all about it"
      >
        {admin && (
          <Link href="/community/weekly?preview=1" className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
            Admin: proof of this week so far →
          </Link>
        )}
      </PageHeader>
      <CommunityTabs />
      {children}
    </div>
  );
}

export function BackIssues({ issues, current }: { issues: Pick<Issue, "issue_no" | "week_start" | "week_end">[]; current: number | null }) {
  if (issues.length < 2) return null;
  return (
    <section className="space-y-3">
      <h2 className="kicker">Back issues</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {issues.map((i) => (
          <li key={i.issue_no}>
            <Link
              href={`/community/weekly/${i.issue_no}`}
              aria-current={i.issue_no === current ? "page" : undefined}
              className={`flex items-baseline justify-between gap-3 rounded-[3px] border-[1.5px] border-ink px-3 py-2 transition-colors duration-200 ${i.issue_no === current ? "bg-ink text-paper-light" : "bg-paper-light hover:bg-riso-yellow/40"}`}
            >
              <span className="headline text-xl">No. {String(i.issue_no).padStart(2, "0")}</span>
              <span className="font-mono text-[10px] uppercase tracking-wider opacity-80">{formatWeek(i.week_start, i.week_end)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export { IssueView };
