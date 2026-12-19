import Link from "next/link";
import type { Author } from "@tunemate/core/community/shared";
import { MIXTAPE_THEMES } from "@tunemate/core/community/shared";
import type { Feature, Issue } from "@/lib/weekly/server";
import { agreePercent, formatWeek } from "@tunemate/core/weekly/shared";
import { binCategory, capitalise } from "@tunemate/core/bins/classify";
import { Byline, PlayLink, SongRow } from "@/components/community/SongCard";
import type { SongSnap } from "@tunemate/core/community/shared";
import { ShareIssueButton } from "./ShareIssueButton";
import { ArtGlow } from "@/components/ArtGlow";
import { ArtZoom } from "@/components/ArtZoom";

type Snap = Record<string, unknown>;
const s = (f: Feature) => f.snapshot as Snap;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Kicker({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-[13px] font-bold ${className}`}>{children}</p>;
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="border-b border-rule py-2.5 last:border-b-0">
      <p className="headline text-[31px] leading-none">{n.toLocaleString()}</p>
      <p className="text-[13px] text-ink-muted">{label}</p>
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
    <article className="sheet relative overflow-hidden">
      {/* Masthead */}
      <header className="relative border-b-[3px] border-double border-ink px-5 pb-4 pt-6 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px] text-ink-muted">
          <span>{preview ? "Proof · not published" : issue.issue_no ? `Issue No. ${String(issue.issue_no).padStart(2, "0")}` : "Issue"}</span>
          <span>{formatWeek(issue.week_start, issue.week_end)}</span>
          <span>Free, always</span>
        </div>
        <h2 className="headline mt-2 text-center text-[38px] leading-none sm:text-[62px]">
          TuneMate <span className="text-riso-red">Weekly</span>
        </h2>
        <p className="mt-2 text-center text-[15px] text-ink-soft">The week in songs, swaps, fights and finds, printed from what members actually did.</p>
        {preview && (
          <span className="absolute right-4 top-14 rounded-2xl border-2 border-riso-red px-2 py-1 text-[13px] font-bold text-riso-red">
            Proof
          </span>
        )}
      </header>

      {empty && (
        <p className="border-b border-ink px-6 py-8 text-center text-lg text-ink-soft">
          A quiet week: nothing featured made it to print. Here are the numbers anyway.
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="min-w-0 lg:border-r lg:border-ink">
          {/* Cover story */}
          {sotw && (
            <section className="relative overflow-hidden border-b border-ink p-5 sm:p-8">
              <ArtGlow url={(s(sotw).song as SongSnap).art_url} x="15%" y="60%" />
              <Kicker className="relative text-riso-red">Cover story · Song of the week</Kicker>
              <div className="relative mt-4 flex flex-col gap-5 sm:flex-row">
                <div className="relative shrink-0 self-start">
                  <ArtZoom
                    url={(s(sotw).song as SongSnap).art_url}
                    seed={(s(sotw).song as SongSnap).title}
                    alt={`${(s(sotw).song as SongSnap).title} by ${(s(sotw).song as SongSnap).artist}`}
                    caption={`${(s(sotw).song as SongSnap).title} · ${(s(sotw).song as SongSnap).artist}`}
                    className="h-48 w-48 rounded-art border border-ink shadow-art sm:h-56 sm:w-56"
                  />
                  <span className="absolute -bottom-3 -right-3 rounded-full border border-ink bg-riso-yellow px-2.5 py-1 text-[13px] font-bold text-vinyl">
                    No. 1
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="headline text-[28px] leading-none sm:text-[36px]">{(s(sotw).song as SongSnap).title}</h3>
                  <p className="mt-1 text-xl text-ink-soft">by {(s(sotw).song as SongSnap).artist}</p>
                  {typeof s(sotw).note === "string" && (s(sotw).note as string).length > 0 && (
                    <blockquote className="mt-4 border-l-[3px] border-riso-red pl-3 text-[17px] leading-snug">&ldquo;{s(sotw).note as string}&rdquo;</blockquote>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {who(sotw) && <Byline author={who(sotw)!} />}
                    <PlayLink song={s(sotw).song as SongSnap} />
                  </div>
                  <p className="mt-3 text-[13px] text-ink-muted">
                    {plural(Number(s(sotw).reactions), "reaction")} · {plural(Number(s(sotw).replies), "song")} sent back · most engagement of the week
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Most divisive take */}
          {take && (
            <section className="halftone relative border-b border-ink bg-riso-red p-5 text-cream sm:p-8">
              <Kicker>Most divisive take</Kicker>
              <p className="mt-3 text-[26px] leading-tight sm:text-[32px]">&ldquo;{s(take).body as string}&rdquo;</p>
              <div className="mt-5">
                <div className="flex h-5 overflow-hidden rounded-art border border-vinyl bg-cream">
                  <div className="h-full bg-riso-yellow" style={{ width: `${agreePercent(Number(s(take).agree), Number(s(take).disagree))}%` }} />
                  <div className="h-full flex-1 bg-vinyl" />
                </div>
                <div className="mt-1.5 flex justify-between text-[13px] font-bold">
                  <span>{agreePercent(Number(s(take).agree), Number(s(take).disagree))}% agree</span>
                  <span>{Number(s(take).agree) + Number(s(take).disagree)} responses</span>
                  <span>{100 - agreePercent(Number(s(take).agree), Number(s(take).disagree))}% disagree</span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 [&_a]:text-cream [&_span]:text-cream">
                {who(take) && <Byline author={who(take)!} />}
                <Link href={`/community/takes/${take.target_id}`} className="text-[13px] font-bold underline decoration-2 underline-offset-4">
                  Join the fight →
                </Link>
              </div>
            </section>
          )}

          <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)] [&>section]:min-w-0">
            {/* Underground */}
            {digs.length > 0 && (
              <section className="border-b border-ink p-5 sm:p-6 md:border-r lg:border-r-0">
                <Kicker className="text-riso-blue">Underground discoveries</Kicker>
                <p className="mt-1 text-sm text-ink-muted">Dug out of the Dusty Bins this week. Owners stay anonymous.</p>
                <ol className="mt-4 space-y-3">
                  {digs.map((f, i) => (
                    <li key={f.target_id}>
                      <SongRow song={s(f).song as SongSnap} index={i} size="sm">
                        <p className="text-[13px] text-ink-muted">
                          {s(f).category ? `${binCategory(String(s(f).category)).short} · ` : ""}
                          kept by {Number(s(f).diggers)} {Number(s(f).diggers) === 1 ? "digger" : "diggers"}
                        </p>
                      </SongRow>
                    </li>
                  ))}
                </ol>
                <Link href="/community/bins" className="mt-4 inline-block text-[13px] font-bold hover:text-riso-red">
                  Dig yourself →
                </Link>
              </section>
            )}

            {/* Mixtapes */}
            {tapes.length > 0 && (
              <section className="border-b border-ink p-5 sm:p-6">
                <Kicker className="text-riso-green">Community mixtapes</Kicker>
                <p className="mt-1 text-sm text-ink-muted">Tapes a recipient loved enough to put on their public shelf.</p>
                <ul className="mt-4 space-y-3">
                  {tapes.map((f) => {
                    const theme = MIXTAPE_THEMES.find((t) => t.id === s(f).theme) ?? MIXTAPE_THEMES[0];
                    return (
                      <li key={f.target_id}>
                        <Link href={`/community/mixtapes/${f.target_id}`} className={`block rounded-2xl border border-ink p-3 transition duration-200 hover:-translate-y-0.5 ${theme.bg} ${theme.fg}`}>
                          <p className="text-2xl leading-tight">{s(f).title as string}</p>
                          <p className="mt-1 text-[13px] opacity-80">
                            {theme.emoji} {theme.label} · {plural(Number(s(f).tracks), "song")} · {plural(Number(s(f).reactions), "reaction")}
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
              <section className="border-b border-ink p-5 sm:p-6 md:border-r lg:border-r-0">
                <Kicker className="text-riso-red">Challenge highlights</Kicker>
                {challenges.map((f) => (
                  <div key={f.target_id} className="mt-3">
                    <Link href={`/community/challenges/${s(f).challenge_id}`} className="headline text-2xl leading-tight hover:text-riso-red">
                      {s(f).challenge as string}
                    </Link>
                    <p className="text-[13px] text-ink-muted">
                      Top entry of {Number(s(f).entries)} · {plural(Number(s(f).reactions), "reaction")}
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
              <section className="border-b border-ink p-5 sm:p-6">
                <Kicker className="text-riso-pink">Exquisite corpse, unfolded</Kicker>
                {corpses.map((f) => (
                  <Link key={f.target_id} href={`/community/corpse/${f.target_id}`} className="mt-3 block hover:text-riso-red">
                    <p className="headline text-2xl leading-tight">{s(f).theme ? `“${s(f).theme as string}”` : "A blind chain"}</p>
                    <p className="text-[13px] text-ink-muted">
                      {Number(s(f).length)} songs · {Number(s(f).contributors)} strangers
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">Opens with {(s(f).songs as string[]).slice(0, 2).join(", then ")}…</p>
                  </Link>
                ))}
              </section>
            )}
          </div>

          {/* Desk picks */}
          {picks.length > 0 && (
            <section className="border-b border-ink p-5 sm:p-8 lg:border-b-0">
              <Kicker>From the desk</Kicker>
              <p className="mt-1 text-sm text-ink-muted">Picked by a simple rule, stated next to each pick. No secret editor.</p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {picks.map((f) => (
                  <li key={f.target_id} className="rounded-2xl border border-ink bg-paper-light p-4">
                    <p className="text-[13px] font-bold text-riso-blue">{f.reason}</p>
                    {s(f).kind === "take" ? (
                      <Link href={`/community/takes/${f.target_id}`} className="mt-2 block text-lg leading-snug hover:text-riso-red">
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

        {/* By the numbers */}
        <aside className="bg-paper-light p-5 sm:p-6">
          <Kicker className="text-riso-red">By the numbers</Kicker>
          <div className="mt-2">
            <Stat n={st.songsShared} label="Songs shared" />
            <Stat n={st.mixtapesCreated} label="Mixtapes made" />
            <Stat n={st.newDiscoveries} label="Dusty bins finds kept" />
            <Stat n={st.activeContributors} label="Active members" />
          </div>
          {st.topGenres.length > 0 && (
            <div className="mt-5">
              <Kicker className="text-ink-muted">Top genres shared</Kicker>
              <ol className="mt-2 space-y-1">
                {st.topGenres.map((g, i) => (
                  <li key={g.name} className="flex items-baseline gap-2">
                    <span className="text-[13px] font-bold text-riso-red">{i + 1}</span>
                    <span className="headline text-xl">{capitalise(g.name)}</span>
                    <span className="ml-auto text-[13px] text-ink-muted">{g.count}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {credited.length > 0 && (
            <div className="mt-6 border-t border-ink pt-4">
              <Kicker className="text-ink-muted">In this issue</Kicker>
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
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-double border-ink px-5 py-4 sm:px-8">
          <p className="text-[13px] text-ink-muted">Printed {new Date(issue.published_at ?? Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · deleted or reported posts are pulled from every issue</p>
          <ShareIssueButton issueNo={issue.issue_no} />
        </footer>
      )}
    </article>
  );
}
