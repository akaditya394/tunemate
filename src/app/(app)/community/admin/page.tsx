import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdmin, loadAuthors, unknownAuthor } from "@/lib/community/server";
import { timeAgo } from "@tunemate/core/format";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ModerateButtons } from "./ModerateButtons";

const TABLE: Record<string, { table: string; text: string; link: (row: Record<string, string>) => string }> = {
  hot_take: { table: "hot_takes", text: "body", link: (r) => `/community/takes/${r.id}` },
  hot_take_comment: { table: "hot_take_comments", text: "body", link: (r) => `/community/takes/${r.take_id}` },
  song_of_day: { table: "song_of_day", text: "note", link: (r) => `/community/today?day=${r.day}` },
  challenge_submission: { table: "challenge_submissions", text: "id", link: (r) => `/community/challenges/${r.challenge_id}` },
  submission_comment: { table: "submission_comments", text: "body", link: () => "/community/challenges" },
};

export default async function ModerationPage() {
  const { supabase, user } = await requireUser();
  if (!(await isAdmin(supabase, user.id))) notFound();
  const { data: reports } = await supabase
    .from("content_reports")
    .select("id, reporter_id, target_type, target_id, reason, details, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(100);

  // Load each reported item (admins only, server side) to show what was reported.
  const admin = createAdminClient();
  const items = new Map<string, Record<string, string>>();
  for (const [type, cfg] of Object.entries(TABLE)) {
    const ids = (reports ?? []).filter((r) => r.target_type === type).map((r) => r.target_id);
    if (!ids.length) continue;
    const { data } = await admin.from(cfg.table).select("*").in("id", ids);
    (data ?? []).forEach((row) => items.set(`${type}:${row.id}`, row as Record<string, string>));
  }
  const authors = await loadAuthors(user.id, [
    ...(reports ?? []).map((r) => r.reporter_id),
    ...[...items.values()].map((r) => r.user_id),
  ]);
  const name = (id: string) => (authors.get(id) ?? unknownAuthor(id)).display_name;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader kicker="Community · Admin" title="Moderation" standfirst="Reported posts and comments. Hiding removes it for everyone except its author." />
      {!reports?.length ? (
        <EmptyState title="All quiet" body="No open reports. Nice crowd." scribble="nothing to see" />
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => {
            const item = items.get(`${r.target_type}:${r.target_id}`);
            const cfg = TABLE[r.target_type];
            return (
              <li key={r.id} className="sheet space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <span>
                    {r.target_type.replace(/_/g, " ")} · {r.reason} · reported by {name(r.reporter_id)} · {timeAgo(r.created_at)}
                  </span>
                  {item && cfg && (
                    <Link href={cfg.link(item)} className="font-semibold text-ink underline">
                      Open
                    </Link>
                  )}
                </div>
                {item ? (
                  <blockquote className="border-l-4 border-riso-red pl-3">
                    <p className="text-sm font-semibold">{name(item.user_id)}</p>
                    <p className="font-serif text-[16px]">
                      {r.target_type === "song_of_day" ? `${item.title} by ${item.artist}${item.note ? ` — “${item.note}”` : ""}` : r.target_type === "challenge_submission" ? "A 5-song entry" : item[cfg.text]}
                    </p>
                  </blockquote>
                ) : (
                  <p className="font-serif italic text-ink-muted">Already deleted.</p>
                )}
                {r.details && <p className="text-sm text-ink-soft">Note: {r.details}</p>}
                <ModerateButtons reportId={r.id} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
