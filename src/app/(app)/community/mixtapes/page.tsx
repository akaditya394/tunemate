import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { ago } from "@tunemate/core/format";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { MixtapeCard } from "@/components/community/MixtapeCard";
import { CommunityTabs } from "../CommunityTabs";

type Track = { position: number; art_url: string | null; title: string; artist: string };
interface Received {
  mixtape_id: string;
  sent_at: string;
  seen_at: string | null;
  saved: boolean;
  response: string | null;
  mixtapes: { id: string; title: string; theme: string; creator_id: string; mixtape_tracks: Track[] } | null;
}
interface Sent {
  id: string;
  title: string;
  theme: string;
  created_at: string;
  mixtape_tracks: Track[];
  mixtape_recipients: { recipient_id: string; seen_at: string | null; response: string | null }[];
}

const byPos = (t: Track[]) => [...t].sort((a, b) => a.position - b.position);

export default async function MixtapesPage() {
  const { supabase, user } = await requireUser();
  const [{ data: received }, { data: sent }] = await Promise.all([
    supabase
      .from("mixtape_recipients")
      .select("mixtape_id, sent_at, seen_at, saved, response, mixtapes(id, title, theme, creator_id, mixtape_tracks(position, art_url, title, artist))")
      .eq("recipient_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(60)
      .returns<Received[]>(),
    supabase
      .from("mixtapes")
      .select("id, title, theme, created_at, mixtape_tracks(position, art_url, title, artist), mixtape_recipients(recipient_id, seen_at, response)")
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60)
      .returns<Sent[]>(),
  ]);
  const inbox = (received ?? []).filter((r) => r.mixtapes);
  const authors = await loadAuthors(user.id, [
    ...inbox.map((r) => r.mixtapes!.creator_id),
    ...(sent ?? []).flatMap((m) => m.mixtape_recipients.map((r) => r.recipient_id)),
  ]);
  const name = (id: string) => (authors.get(id) ?? unknownAuthor(id)).display_name;
  const unseen = inbox.filter((r) => !r.seen_at).length;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · Mixtape exchange"
        title={
          <>
            Made <span className="text-riso-red">for you</span>
          </>
        }
        standfirst="Five to ten songs, a title and a note. The oldest love language in music, now with fewer tangled tapes."
        scribble="press play ▶"
      >
        <Link href="/community/mixtapes/new" className="btn-primary mt-5">
          + Make a mixtape
        </Link>
      </PageHeader>
      <CommunityTabs />

      <section>
        <h2 className="label">In your mailbox · {inbox.length}{unseen ? ` · ${unseen} new` : ""}</h2>
        {inbox.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {inbox.map((r, i) => {
              const m = r.mixtapes!;
              return (
                <li key={m.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <MixtapeCard
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    creatorName={name(m.creator_id)}
                    trackCount={m.mixtape_tracks.length}
                    covers={byPos(m.mixtape_tracks)}
                    badge={!r.seen_at ? "New" : r.saved ? "On shelf" : null}
                    footer={<span className="font-serif text-[13px] italic">{r.response ? "You replied" : `Arrived ${ago(r.sent_at)}`}</span>}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="No tapes yet" body="When a match sends you a mixtape, it lands here. Why not start the exchange yourself?" href="/community/mixtapes/new" cta="Make one" scribble="mailbox: empty" />
        )}
      </section>

      {sent && sent.length > 0 && (
        <section>
          <h2 className="label">You sent · {sent.length}</h2>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {sent.map((m) => {
              const replies = m.mixtape_recipients.filter((r) => r.response).length;
              const seen = m.mixtape_recipients.filter((r) => r.seen_at).length;
              return (
                <li key={m.id}>
                  <MixtapeCard
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    creatorName="you"
                    trackCount={m.mixtape_tracks.length}
                    covers={byPos(m.mixtape_tracks)}
                    badge={replies ? `${replies} repl${replies === 1 ? "y" : "ies"}` : null}
                    footer={
                      <span className="font-serif text-[13px] italic">
                        To {m.mixtape_recipients.map((r) => name(r.recipient_id)).join(", ")} · {seen}/{m.mixtape_recipients.length} played
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
