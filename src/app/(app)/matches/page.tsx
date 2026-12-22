import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getPeople } from "@/server/services/people";
import { deskCopy, MATCH_SORTS, parseMatchSort, type DeskKind } from "@tunemate/core/api/people";
import { EmptyState } from "@/components/EmptyState";
import { Discoveries } from "./Discoveries";
import { Desk, type DeskItem } from "./Desk";
import { Lineup } from "./Lineup";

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
  const head = (
    <div key="head" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
      <Desk items={desk} />
      {people.personality && (
        <p className="text-[16px] text-ink-soft">
          You&apos;re{" "}
          <Link href="/taste" className="link text-ink">
            {people.personality.replace(/^[^\p{L}]+/u, "")}
          </Link>
        </p>
      )}
    </div>
  );

  if (people.state !== "active") {
    const empty =
      people.state === "hidden"
        ? { title: "You're hidden", body: "Turn on discoverability in your profile to see people and be seen. It works both ways.", href: "/profile", cta: "Open privacy settings" }
        : people.state === "no_tracks"
          ? { title: "Bring songs", body: "Add one playlist, or type a few songs you love, and we'll start comparing your taste with everyone else's.", href: "/playlists", cta: "Add your songs" }
          : { title: "You're early", body: "As friends join and add playlists, their names go up here. Send them the link!" };
    return (
      <div className="stock bleed">
        <div className="pt-3">{head}</div>
        <h1 className="sr-only">Your matches</h1>
        <div className="-mx-5 sm:-mx-8">
          <EmptyState {...empty} />
        </div>
      </div>
    );
  }

  return (
    <>
      <Lineup
        people={byRank}
        order={matches.map((m) => m.userId)}
        twinId={twin?.userId ?? null}
        head={head}
        myArt={people.art[0]?.url ?? null}
        sort={
          <nav key="sort" aria-label="Sort everyone" className="flex flex-wrap gap-2">
            {MATCH_SORTS.map((s) => (
              <Link
                key={s.id}
                href={s.id === "score" ? "/matches" : `/matches?sort=${s.id}`}
                scroll={false}
                aria-current={sort === s.id ? "true" : undefined}
                className={`chip ${sort === s.id ? "chip-on" : ""}`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        }
      />
      <p className="mt-4 max-w-[70ch] text-[15px] text-ink-muted">{TUNEMATE_SCORE_NOTE}</p>
      {discoveries.length > 0 && <Discoveries picks={discoveries} />}
    </>
  );
}
