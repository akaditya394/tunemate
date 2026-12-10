import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getWeeklyIssue } from "@/server/services/weekly";
import { BackIssues, IssueView, WeeklyShell, viewProps } from "../shared-page";

export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  return { title: `TuneMate Weekly · Issue ${(await params).no}` };
}

export default async function BackIssuePage({ params }: { params: Promise<{ no: string }> }) {
  const no = Number((await params).no);
  if (!Number.isInteger(no) || no < 1 || no > 100000) notFound();
  const weekly = await getWeeklyIssue(await requireUser(), no);
  if (!weekly?.current) notFound();
  return (
    <WeeklyShell admin={weekly.isAdmin}>
      <IssueView {...viewProps(weekly.current)} />
      <BackIssues issues={weekly.backIssues} current={no} />
    </WeeklyShell>
  );
}
