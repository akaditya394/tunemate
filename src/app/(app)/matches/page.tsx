import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getPeople } from "@/server/services/people";
import { deskCopy, MATCH_SORTS, parseMatchSort, type DeskKind } from "@tunemate/core/api/people";
import { EmptyState } from "@/components/EmptyState";
import { SectionHead } from "@/components/SectionHead";
import { MatchCard } from "./MatchCard";
import { TwinCard } from "./TwinCard";
import { Discoveries } from "./Discoveries";
import { FrontPage, type DeskItem } from "./FrontPage";

const DESK_HREF: Record<DeskKind, string> = {
  requests: "/connections",
  turn: "/community/corpse",
  tapes: "/community/mixtapes",
  weekly: "/community/weekly",
  today: "/community/today",
};

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const sort = parseMatchSort((await searchParams).sort);
  const people = await getPeople(await requireUser(), sort);
  const { twin, discoveries, matches } = people;
  const desk: DeskItem[] = people.desk.map((d) => ({ href: DESK_HREF[d.kind], ...deskCopy(d) }));

  return (
    <div className="space-y-12">
      <FrontPage name={people.firstName} art={people.art} personality={people.personality} desk={desk} />

      {people.state === "hidden" ? (
        <EmptyState
          title="You're off the radio"
          body="Turn on discoverability in your profile to see and appear in matches. It works both ways."
          href="/profile"
          cta="Open privacy settings"
          scribble="stealth mode"
        />
      ) : people.state === "no_tracks" ? (
        <EmptyState
          title="Your crate is empty"
          body="Add one playlist and we'll start comparing your taste with everyone else's."
          href="/playlists"
          cta="Add a playlist"
        />
      ) : people.state === "no_matches" ? (
        <EmptyState
          title="First one here"
          body="You're early to the party. As friends join and add playlists, they'll line up here. Send them the link!"
          scribble="soundcheck…"
        />
      ) : (
        <>
          {twin && <TwinCard twin={twin} connection={twin.connection} />}
          {discoveries.length > 0 && <Discoveries picks={discoveries} />}
          <section aria-labelledby="ranked-heading" className="space-y-5">
            <SectionHead no={discoveries.length ? "03" : "02"} id="ranked-heading" title="Everyone, ranked" caption={`${matches.length} listener${matches.length === 1 ? "" : "s"} · scores update when anyone changes a playlist`} />
            <nav aria-label="Sort matches" className="flex flex-wrap gap-1.5">
              {MATCH_SORTS.map((s) => (
                <Link
                  key={s.id}
                  href={s.id === "score" ? "/matches" : `/matches?sort=${s.id}`}
                  scroll={false}
                  aria-current={sort === s.id ? "true" : undefined}
                  className={`chip px-3 py-1 font-semibold transition-colors duration-200 ${sort === s.id ? "!border-ink bg-ink text-paper-light" : "hover:bg-ink/5"}`}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
            <ul className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {matches.map((m, i) => (
                <li key={m.userId} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <MatchCard
                    rank={m.rank}
                    otherId={m.userId}
                    profile={{ display_name: m.displayName, avatar_url: m.avatarUrl, bio: m.bio, city: m.city }}
                    details={m.details}
                    connection={m.connection}
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {matches.length ? (
        <p className="text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          <Link href="/taste" className="text-ink underline decoration-riso-red decoration-2 underline-offset-4">
            Read your liner notes
          </Link>
        </p>
      ) : null}
    </div>
  );
}
