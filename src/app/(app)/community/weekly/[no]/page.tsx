import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/community/server";
import { BackIssues, ISSUE_COLUMNS, IssueView, WeeklyShell, issueModel } from "../shared-page";

export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  return { title: `TuneMate Weekly · Issue ${(await params).no}` };
}

export default async function BackIssuePage({ params }: { params: Promise<{ no: string }> }) {
  const no = Number((await params).no);
  if (!Number.isInteger(no) || no < 1 || no > 100000) notFound();
  const { supabase, user } = await requireUser();
  const [{ data: row }, { data: issues }, admin] = await Promise.all([
    supabase.from("weekly_issues").select(ISSUE_COLUMNS).eq("issue_no", no).maybeSingle(),
    supabase.from("weekly_issues").select("issue_no, week_start, week_end").order("week_start", { ascending: false }).limit(60),
    isAdmin(supabase, user.id),
  ]);
  if (!row) notFound();
  return (
    <WeeklyShell admin={admin}>
      <IssueView {...await issueModel(supabase, user.id, row)} />
      <BackIssues issues={issues ?? []} current={no} />
    </WeeklyShell>
  );
}
