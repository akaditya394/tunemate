import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getInbox } from "@/server/services/social";
import { timeAgo } from "@tunemate/core/format";
import { Avatar } from "@/components/Art";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { RequestActions } from "./RequestActions";

export default async function ConnectionsPage() {
  const { incoming, outgoing, chats } = await getInbox(await requireUser());

  return (
    <div className="space-y-10 animate-fade-up">
      <PageHeader
        kicker="Swap songs"
        title={
          <>
            The <span className="text-riso-red">chats</span>
          </>
        }
        standfirst="A chat opens once you both say yes. Paste any song link and it turns into a playable card."
      />

      {incoming.length > 0 && (
        <section>
          <h2 className="label">Knocking on your door · {incoming.length}</h2>
          <ul className="space-y-3">
            {incoming.map((c) => (
              <li key={c.connectionId} className="sheet flex items-center gap-3 border-riso-red p-3 shadow-[4px_4px_0_#e5432d]">
                <Link href={`/u/${c.other.id}`}>
                  <Avatar url={c.other.avatar_url} name={c.other.display_name} seed={c.other.id} className="h-12 w-12" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${c.other.id}`} className="headline block truncate text-2xl hover:text-riso-red">
                    {c.other.display_name}
                  </Link>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    {c.score !== null ? <span className="font-semibold text-riso-red">{c.score}% in tune · </span> : null}
                    {timeAgo(c.created_at)}
                  </div>
                </div>
                <RequestActions connectionId={c.connectionId} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="label">Conversations</h2>
        {chats.length ? (
          <ul className="sheet divide-y-[1.5px] divide-ink overflow-hidden">
            {chats.map((c) => {
              const last = c.last;
              return (
                <li key={c.connectionId}>
                  <Link href={`/chat/${c.connectionId}`} className="group flex items-center gap-3 p-4 transition hover:bg-riso-yellow/40">
                    <Avatar url={c.other.avatar_url} name={c.other.display_name} seed={c.other.id} className="h-12 w-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="headline truncate text-2xl group-hover:text-riso-red">{c.other.display_name}</span>
                        {last && <span className="shrink-0 font-mono text-[11px] text-ink-muted">{timeAgo(last.created_at)}</span>}
                      </div>
                      <div className="truncate text-[15px] text-ink-soft">
                        {last ? (
                          `${last.mine ? "You: " : ""}${last.body}`
                        ) : (
                          <span className="font-serif italic">Nothing yet. Break the silence with a banger.</span>
                        )}
                      </div>
                    </div>
                    {c.score !== null && (
                      <span className="shrink-0 -rotate-6 rounded-full border-[1.5px] border-riso-red px-2 py-0.5 font-mono text-[11px] font-bold text-riso-red">
                        {c.score}%
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title="Quiet in here"
            body="Connect with someone from Your People. Once they accept, your conversation shows up here."
            href="/matches"
            cta="Find your people"
            scribble="dead air…"
          />
        )}
      </section>

      {outgoing.length > 0 && (
        <section>
          <h2 className="label">Waiting on them · {outgoing.length}</h2>
          <ul className="flex flex-wrap gap-2">
            {outgoing.map((c) => (
              <li key={c.connectionId}>
                <Link href={`/u/${c.other.id}`} className="chip gap-2 border-dashed py-1 pl-1 pr-3 text-[12px] hover:bg-riso-yellow">
                  <Avatar url={c.other.avatar_url} name={c.other.display_name} seed={c.other.id} className="h-6 w-6 text-[9px]" />
                  {c.other.display_name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
