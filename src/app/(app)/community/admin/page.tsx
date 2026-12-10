import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getModerationQueue } from "@/server/services/moderation";
import { authorOf, type ModerationReport } from "@tunemate/core/api/community";
import { timeAgo } from "@tunemate/core/format";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ModerateButtons } from "./ModerateButtons";
import { PersonReportButtons } from "./PersonReportButtons";

/** Where a reported item lives on the website. */
function hrefOf(l: NonNullable<ModerationReport["item"]>["link"]): string {
  switch (l.type) {
    case "hot_take":
      return `/community/takes/${l.id}`;
    case "hot_take_comment":
      return `/community/takes/${l.take_id}`;
    case "song_of_day":
      return `/community/today?day=${l.day}`;
    case "challenge_submission":
      return `/community/challenges/${l.challenge_id}`;
    default:
      return "/community/challenges";
  }
}

export default async function ModerationPage() {
  const queue = await getModerationQueue(await requireUser());
  if (!queue) notFound();
  const { reports, people } = queue;
  const name = (id: string) => authorOf(queue.authors, id).display_name;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader kicker="Community · Admin" title="Moderation" standfirst="Reported people, posts and comments. Hiding a post removes it for everyone except its author." />
      <section aria-labelledby="people-reports" className="space-y-4">
        <h2 id="people-reports" className="headline text-2xl">Reported people</h2>
        {!people.length ? (
          <p className="font-serif italic text-ink-muted">No open reports about people.</p>
        ) : (
          <ul className="space-y-4">
            {people.map((p) => (
              <li key={p.id} className="sheet space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <span>
                    {p.reason} · {p.connection_id ? "from a chat" : "from their profile"} · reported by {name(p.reporter_id)} · {timeAgo(p.created_at)}
                  </span>
                  <Link href={`/u/${p.reported_id}`} className="font-semibold text-ink underline">
                    Open profile
                  </Link>
                </div>
                <p className="text-sm font-semibold">{name(p.reported_id)}</p>
                {p.details && <p className="text-sm text-ink-soft">Note: {p.details}</p>}
                <p className="text-xs text-ink-muted">To remove the account, delete the user in Supabase (Authentication → Users); everything they made goes with it.</p>
                <PersonReportButtons reportId={p.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <h2 className="headline text-2xl">Reported posts</h2>
      {!reports.length ? (
        <EmptyState title="All quiet" body="No open reports. Nice crowd." scribble="nothing to see" />
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => {
            const item = r.item;
            return (
              <li key={r.id} className="sheet space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <span>
                    {r.target_type.replace(/_/g, " ")} · {r.reason} · reported by {name(r.reporter_id)} · {timeAgo(r.created_at)}
                  </span>
                  {item && (
                    <Link href={hrefOf(item.link)} className="font-semibold text-ink underline">
                      Open
                    </Link>
                  )}
                </div>
                {item ? (
                  <blockquote className="border-l-4 border-riso-red pl-3">
                    <p className="text-sm font-semibold">{name(item.user_id)}</p>
                    <p className="font-serif text-[16px]">
                      {item.text}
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
