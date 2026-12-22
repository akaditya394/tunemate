import Link from "next/link";
import { Bar } from "@/components/DialStrip";
import { glowVars, tapeGlow } from "@/lib/inks";
import type { Author } from "@tunemate/core/community/shared";
import { MIXTAPE_THEMES } from "@tunemate/core/community/shared";
import type { Feature, Issue } from "@/lib/weekly/server";
import { agreePercent, formatWeek } from "@tunemate/core/weekly/shared";
import { binCategory, capitalise } from "@tunemate/core/bins/classify";
import { Byline, PlayLink, SongRow } from "@/components/community/SongCard";
import type { SongSnap } from "@tunemate/core/community/shared";
import { ShareIssueButton } from "./ShareIssueButton";
import { ArtZoom } from "@/components/ArtZoom";

type Snap = Record<string, unknown>;
const s = (f: Feature) => f.snapshot as Snap;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Kicker({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`headline text-[21px] ${className}`}>{children}</p>;
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <p className="display text-[32px] sm:text-[40px] tabular-nums">{n.toLocaleString()}</p>
      <p className="text-[15px] text-ink-muted">{label}</p>
    </div>
  );
}

export function IssueView({
  issue,
  features,
  authors,
  preview = false,
}: {
  issue: Issue;
  features: Feature[];
  authors: Map<string, Author>;
  preview?: boolean;
}) {
  const by = (section: Feature["section"]) => features.filter((f) => f.section === section).sort((a, b) => a.rank - b.rank);
  const who = (f: Feature) => (f.author_id ? authors.get(f.author_id) : undefined);
  const sotw = by("song_of_week")[0];
  const take = by("divisive_take")[0];
  const digs = by("underground");
  const tapes = by("mixtapes");
  const challenges = by("challenge");
  const corpses = by("corpse");
  const picks = by("desk_pick");
  const credited = [...new Map(features.flatMap((f) => (who(f) ? [[who(f)!.id, who(f)!] as const] : []))).values()];
  const st = issue.stats;
  const empty = !features.length;

  return (
    <article>
      {/* Masthead */}
      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[16px] text-ink-muted">
          <span>{preview ? "Proof, not published" : formatWeek(issue.week_start, issue.week_end)}</span>
          <span>{preview ? formatWeek(issue.week_start, issue.week_end) : "Free, always"}</span>
        </div>
        <h2 className="display mt-1 text-[36px] sm:text-[54px]">
          {issue.issue_no && !preview ? `Issue ${issue.issue_no}` : "The proof"}
        </h2>
        <p className="mt-2 max-w-[52ch] text-[17px] text-ink-soft leading-snug">The week in songs, swaps, fights and finds, from what members actually did.</p>
      </header>

      {empty && (
        <p className="mt-6 text-[17px] text-ink-soft">
          A quiet week: nothing got featured. Here are the numbers anyway.
        </p>
      )}

      <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-ink py-6 md:grid-cols-4" aria-label="By the numbers" role="group">
        <Stat n={st.songsShared} label="Songs shared" />
        <Stat n={st.mixtapesCreated} label="Mixtapes made" />
        <Stat n={st.newDiscoveries} label="Dusty bins finds kept" />
        <Stat n={st.activeContributors} label="Active members" />
      </div>

      <div className={empty ? "" : "grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_16rem]"}>
        <div className="min-w-0 lg:pr-10">
          {/* Cover story */}
          {sotw && (
            <section className="relative overflow-hidden py-8">
              <Kicker className="relative ">Song of the week</Kicker>
              <div className="relative mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div className="relative self-start">
                  <ArtZoom
                    url={(s(sotw).song as SongSnap).art_url}
                    seed={(s(sotw).song as SongSnap).title}
                    alt={`${(s(sotw).song as SongSnap).title} by ${(s(sotw).song as SongSnap).artist}`}
                    caption={`${(s(sotw).song as SongSnap).title}, ${(s(sotw).song as SongSnap).artist}`}
                    className="w-full"
                  />
                                  </div>
                <div className="min-w-0">
                  <h3 className="display break-words text-[28px] sm:text-[36px]">{(s(sotw).song as SongSnap).title}</h3>
                  <p className="mt-1 text-xl text-ink-soft">by {(s(sotw).song as SongSnap).artist}</p>
                  {typeof s(sotw).note === "string" && (s(sotw).note as string).length > 0 && (
                    <blockquote className="mt-4 text-[18px] leading-snug">&ldquo;{s(sotw).note as string}&rdquo;</blockquote>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {who(sotw) && <Byline author={who(sotw)!} />}
                    <PlayLink song={s(sotw).song as SongSnap} />
                  </div>
                  <p className="mt-3 text-[15px] text-ink-muted">
                    {plural(Number(s(sotw).reactions), "reaction")}, {plural(Number(s(sotw).replies), "song")} sent back. Most engagement of the week
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Most divisive take */}
          {take && (
            <section className="sheet my-6 p-5 sm:p-7">
              <Kicker>Most divisive take</Kicker>
              <p className="headline mt-4 text-[24px] sm:text-[30px]">&ldquo;{s(take).body as string}&rdquo;</p>
              <div className="mt-5">
                <Bar value={agreePercent(Number(s(take).agree), Number(s(take).disagree))} />
                <div className="mt-1.5 flex justify-between text-[15px] font-bold">
                  <span>{agreePercent(Number(s(take).agree), Number(s(take).disagree))}% agree</span>
                  <span>{Number(s(take).agree) + Number(s(take).disagree)} responses</span>
                  <span>{100 - agreePercent(Number(s(take).agree), Number(s(take).disagree))}% disagree</span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                {who(take) && <Byline author={who(take)!} />}
                <Link href={`/community/takes/${take.target_id}`} className="text-[15px] font-bold underline decoration-2 underline-offset-4">
                  Join the fight
                </Link>
              </div>
            </section>
          )}

          <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)] [&>section]:min-w-0">
            {/* Underground */}
            {digs.length > 0 && (
              <section className="py-8">
                <Kicker>Underground discoveries</Kicker>
                <p className="mt-1 text-[15px] text-ink-muted">Dug out of the Dusty Bins this week. Owners stay anonymous.</p>
                <ol className="mt-4 space-y-3">
                  {digs.map((f, i) => (
                    <li key={f.target_id}>
                      <SongRow song={s(f).song as SongSnap} index={i} size="sm">
                        <p className="text-[15px] text-ink-muted">
                          {s(f).category ? `${binCategory(String(s(f).category)).short}, ` : ""}
                          kept by {Number(s(f).diggers)} {Number(s(f).diggers) === 1 ? "digger" : "diggers"}
                        </p>
                      </SongRow>
                    </li>
                  ))}
                </ol>
                <Link href="/community/bins" className="mt-4 inline-block text-[15px] font-bold hover:text-accent">
                  Dig yourself
                </Link>
              </section>
            )}

            {/* Mixtapes */}
            {tapes.length > 0 && (
              <section className="py-8">
                <Kicker>Community mixtapes</Kicker>
                <p className="mt-1 text-[15px] text-ink-muted">Ones a recipient loved enough to keep on their profile.</p>
                <ul className="mt-4 space-y-3">
                  {tapes.map((f) => {
                    const theme = MIXTAPE_THEMES.find((t) => t.id === s(f).theme) ?? MIXTAPE_THEMES[0];
                    return (
                      <li key={f.target_id}>
                        <Link href={`/community/mixtapes/${f.target_id}`} className="stock block p-4" style={glowVars(tapeGlow(theme.id))}>
                          <p className="headline text-[21px]">{s(f).title as string}</p>
                          <p className="mt-1 text-[15px] opacity-80">
                            {theme.label}, {plural(Number(s(f).tracks), "song")}, {plural(Number(s(f).reactions), "reaction")}
                          </p>
                        </Link>
                        {who(f) && <Byline author={who(f)!} className="mt-1.5" />}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Challenge highlights */}
            {challenges.length > 0 && (
              <section className="py-8">
                <Kicker>Challenge highlights</Kicker>
                {challenges.map((f) => (
                  <div key={f.target_id} className="mt-3">
                    <Link href={`/community/challenges/${s(f).challenge_id}`} className="headline text-[21px] hover:text-accent">
                      {s(f).challenge as string}
                    </Link>
                    <p className="text-[15px] text-ink-muted">
                      Top entry of {Number(s(f).entries)}, {plural(Number(s(f).reactions), "reaction")}
                    </p>
                    {who(f) && <Byline author={who(f)!} className="mt-2" />}
                    <ol className="mt-2 space-y-1.5">
                      {(s(f).songs as SongSnap[]).slice(0, 5).map((x, i) => (
                        <li key={i}>
                          <SongRow song={x} index={i} size="sm" />
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </section>
            )}

            {/* Exquisite corpse */}
            {corpses.length > 0 && (
              <section className="py-8">
                <Kicker>Exquisite corpse, revealed</Kicker>
                {corpses.map((f) => (
                  <Link key={f.target_id} href={`/community/corpse/${f.target_id}`} className="mt-3 block hover:text-accent">
                    <p className="headline text-[21px]">{s(f).theme ? `“${s(f).theme as string}”` : "A blind chain"}</p>
                    <p className="text-[15px] text-ink-muted">
                      {Number(s(f).length)} songs, {Number(s(f).contributors)} people
                    </p>
                    <p className="mt-1 text-[15px] text-ink-soft">Opens with {(s(f).songs as string[]).slice(0, 2).join(", then ")}…</p>
                  </Link>
                ))}
              </section>
            )}
          </div>

          {/* Desk picks */}
          {picks.length > 0 && (
            <section className="py-8">
              <Kicker>From the desk</Kicker>
              <p className="mt-1 text-[15px] text-ink-muted">Picked by a simple rule, stated next to each pick. No secret editor.</p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {picks.map((f) => (
                  <li key={f.target_id} >
                    <p className="text-[16px] font-bold">{f.reason}</p>
                    {s(f).kind === "take" ? (
                      <Link href={`/community/takes/${f.target_id}`} className="mt-2 block text-lg leading-snug hover:text-accent">
                        &ldquo;{s(f).body as string}&rdquo;
                      </Link>
                    ) : (
                      <div className="mt-2">
                        <SongRow song={s(f).song as SongSnap} size="sm" />
                      </div>
                    )}
                    {who(f) && <Byline author={who(f)!} className="mt-3" />}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Genres and credits */}
        <aside className="py-8">
          {st.topGenres.length > 0 && (
            <div>
              <Kicker>Top genres shared</Kicker>
              <ol className="mt-2 space-y-1">
                {st.topGenres.map((g, i) => (
                  <li key={g.name} className="flex items-baseline gap-2">
                    <span className="text-[15px] font-bold ">{i + 1}</span>
                    <span className="text-[16px] font-bold">{capitalise(g.name)}</span>
                    <span className="ml-auto text-[15px] text-ink-muted">{g.count}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {credited.length > 0 && (
            <div className="mt-6 border-t border-ink pt-4">
              <Kicker>In this issue</Kicker>
              <ul className="mt-2 space-y-2">
                {credited.map((a) => (
                  <li key={a.id}>
                    <Byline author={a} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {!preview && issue.issue_no && (
        <footer className="flex flex-wrap items-center justify-between gap-3 py-5">
          <p className="text-[15px] text-ink-muted">Published {new Date(issue.published_at ?? Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. Deleted or reported posts are pulled from every issue</p>
          <ShareIssueButton issueNo={issue.issue_no} />
        </footer>
      )}
    </article>
  );
}
