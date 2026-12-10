import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { timeAgo } from "@tunemate/core/format";
import { Avatar } from "@/components/Art";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { RequestActions } from "./RequestActions";

type P = { id: string; display_name: string; avatar_url: string | null } | null;
interface Row {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  created_at: string;
  requester: P;
  addressee: P;
}

export default async function ConnectionsPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("connections")
    .select(
      "id, requester_id, addressee_id, status, created_at, requester:profiles!connections_requester_id_fkey(id, display_name, avatar_url), addressee:profiles!connections_addressee_id_fkey(id, display_name, avatar_url)",
    )
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .in("status", ["pending", "accepted"])
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  const rows = (data ?? []).map((c) => ({ ...c, other: c.requester_id === user.id ? c.addressee : c.requester }));
  const incoming = rows.filter((c) => c.status === "pending" && c.addressee_id === user.id && c.other);
  const outgoing = rows.filter((c) => c.status === "pending" && c.requester_id === user.id && c.other);
  const chats = rows.filter((c) => c.status === "accepted" && c.other);

  const scores = new Map<string, number>();
  const lastMessage = new Map<string, { body: string; created_at: string; sender_id: string }>();
  const otherIds = rows.map((r) => r.other?.id).filter(Boolean) as string[];
  if (otherIds.length) {
    const { data: m } = await supabase.from("matches").select("other_id, score").eq("user_id", user.id).in("other_id", otherIds);
    m?.forEach((x) => scores.set(x.other_id, x.score));
  }
  if (chats.length) {
    const { data: msgs } = await supabase
      .from("messages")
      .select("connection_id, body, created_at, sender_id")
      .in("connection_id", chats.map((c) => c.id))
      .order("created_at", { ascending: false })
      .limit(300);
    msgs?.forEach((msg) => {
      if (!lastMessage.has(msg.connection_id)) lastMessage.set(msg.connection_id, msg);
    });
  }
  chats.sort((a, b) => (lastMessage.get(b.id)?.created_at ?? b.created_at).localeCompare(lastMessage.get(a.id)?.created_at ?? a.created_at));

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
              <li key={c.id} className="sheet flex items-center gap-3 border-riso-red p-3 shadow-[4px_4px_0_#e5432d]">
                <Link href={`/u/${c.other!.id}`}>
                  <Avatar url={c.other!.avatar_url} name={c.other!.display_name} seed={c.other!.id} className="h-12 w-12" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${c.other!.id}`} className="headline block truncate text-2xl hover:text-riso-red">
                    {c.other!.display_name}
                  </Link>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    {scores.has(c.other!.id) ? <span className="font-semibold text-riso-red">{scores.get(c.other!.id)}% in tune · </span> : null}
                    {timeAgo(c.created_at)}
                  </div>
                </div>
                <RequestActions connectionId={c.id} />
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
              const last = lastMessage.get(c.id);
              return (
                <li key={c.id}>
                  <Link href={`/chat/${c.id}`} className="group flex items-center gap-3 p-4 transition hover:bg-riso-yellow/40">
                    <Avatar url={c.other!.avatar_url} name={c.other!.display_name} seed={c.other!.id} className="h-12 w-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="headline truncate text-2xl group-hover:text-riso-red">{c.other!.display_name}</span>
                        {last && <span className="shrink-0 font-mono text-[11px] text-ink-muted">{timeAgo(last.created_at)}</span>}
                      </div>
                      <div className="truncate text-[15px] text-ink-soft">
                        {last ? (
                          `${last.sender_id === user.id ? "You: " : ""}${last.body}`
                        ) : (
                          <span className="font-serif italic">Nothing yet. Break the silence with a banger.</span>
                        )}
                      </div>
                    </div>
                    {scores.has(c.other!.id) && (
                      <span className="shrink-0 -rotate-6 rounded-full border-[1.5px] border-riso-red px-2 py-0.5 font-mono text-[11px] font-bold text-riso-red">
                        {scores.get(c.other!.id)}%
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
              <li key={c.id}>
                <Link href={`/u/${c.other!.id}`} className="chip gap-2 border-dashed py-1 pl-1 pr-3 text-[12px] hover:bg-riso-yellow">
                  <Avatar url={c.other!.avatar_url} name={c.other!.display_name} seed={c.other!.id} className="h-6 w-6 text-[9px]" />
                  {c.other!.display_name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
