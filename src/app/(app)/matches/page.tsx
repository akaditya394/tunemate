import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getPeople } from "@/server/services/people";
import { deskCopy, MATCH_SORTS, parseMatchSort, type DeskKind } from "@tunemate/core/api/people";
import { EmptyState } from "@/components/EmptyState";
import { Discoveries } from "./Discoveries";
import { Desk, type DeskItem } from "./Desk";
import { Tuner } from "./Tuner";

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

  const byRank = [...matches].sort((a, b) => a.rank - b.rank);

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="headline text-[26px] sm:text-[32px]">Tune in to someone</h1>
          {people.personality && (
            <Link href="/taste" className="chip min-h-[36px] hover:bg-ink/20 hover:text-ink">
              You: {people.personality}
            </Link>
          )}
        </div>
        <Desk items={desk} />
      </header>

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
          <p className="text-[14px] text-ink-soft">{TUNEMATE_SCORE_NOTE}</p>
          <Tuner
            people={byRank}
            order={matches.map((m) => m.userId)}
            twinId={twin?.userId ?? null}
            sort={
              <nav aria-label="Sort everyone" className="flex flex-wrap gap-1.5">
                {MATCH_SORTS.map((s) => (
                  <Link
                    key={s.id}
                    href={s.id === "score" ? "/matches" : `/matches?sort=${s.id}`}
                    scroll={false}
                    aria-current={sort === s.id ? "true" : undefined}
                    className={`chip min-h-[36px] ${sort === s.id ? "!bg-ink !text-paper" : "hover:bg-ink/20"}`}
                  >
                    {s.label}
                  </Link>
                ))}
              </nav>
            }
          />
          {discoveries.length > 0 && <Discoveries picks={discoveries} />}
        </>
      )}

    </div>
  );
}
