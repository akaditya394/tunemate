import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { dedupe } from "@/components/ArtMosaic";
import { Bar } from "@/components/DialStrip";
import { Wall } from "@/components/Wall";
import { SectionHead } from "@/components/SectionHead";
import { Shelf } from "@/components/Shelf";
import { SongColumns } from "@/components/SongColumns";
import { DnaIntro, DnaScores, Languages } from "./DnaSection";

const pct = (share: number) => Math.round(share * 100);

/** Your taste: what kind of listener you are, the songs that say so, then the numbers behind it. */
export function TasteView({ p, shareable = false }: { p: TasteProfile; shareable?: boolean }) {
  const maxCount = Math.max(p.topArtists[0]?.count ?? 1, 1);
  const maxDecade = Math.max(...p.decadeSpread.map((d) => d.share), 0.01);
  const all = Object.values(p.tracks ?? {}).filter((t) => t.art);
  const byArtist = new Map(p.topArtists.map((a) => [a.name, all.find((t) => t.artist === a.name)?.art ?? a.imageUrl]));
  const covers = dedupe([...p.topArtists.map((a) => ({ url: byArtist.get(a.name), seed: a.key })), ...all.map((t) => ({ url: t.art, seed: t.name }))]).filter((c) => c.url);
  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const counts = `${many(p.trackCount, "song")} by ${many(p.artistCount, "artist")} on ${many(p.playlistCount, "playlist")}`;

  return (
    <div className="space-y-16 md:space-y-20">
      <header className="stock bleed top pb-10 md:pb-14">
        <Wall art={[covers[0]?.url, covers[1]?.url]} seed={p.version === 2 ? p.personality.name : p.vibe.label} />
        <DnaIntro p={p} shareable={shareable} counts={counts} />
      </header>

      {p.repeatTracks.length > 0 && (
        <Shelf id="again" title="Again and again" caption="Songs you put in more than one playlist. A hint you love them, not a play count.">
          <SongColumns songs={p.repeatTracks.map((t) => ({ title: t.name, artist: t.artist, art_url: t.art, url: null }))} />
        </Shelf>
      )}

      <DnaScores p={p} seed={covers[0]?.seed ?? p.vibe.label} />

      <div className="grid gap-x-14 gap-y-14 md:grid-cols-2">
        <section aria-labelledby="rotation-heading" className="min-w-0">
          <SectionHead id="rotation-heading" title="Heavy rotation" caption="By how many of their songs are on your playlists." />
          <ol className="mt-5 space-y-4">
            {p.topArtists.slice(0, 8).map((a, i) => (
              <li key={a.key} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3">
                <span className="text-[15px] tabular-nums text-ink-muted">{i + 1}</span>
                <span className="truncate text-[18px] font-bold">{a.name}</span>
                <span className="text-[16px] tabular-nums text-ink-muted">{many(Math.round(a.count), "song")}</span>
                <span className="col-span-2 col-start-2 mt-1.5">
                  <Bar value={(a.count / maxCount) * 100} delay={i * 40} />
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="min-w-0" aria-labelledby="genre-heading">
          <SectionHead id="genre-heading" title="Genres" caption={p.topGenres.length ? "The big families, then what's inside them." : undefined} />
          {p.topFamilies.length > 0 && (
            <ul className="mt-5 space-y-4">
              {p.topFamilies.slice(0, 6).map((f, i) => (
                <li key={f.name}>
                  <p className="flex items-baseline justify-between gap-4">
                    <span className="text-[18px] font-bold first-letter:uppercase">{f.name}</span>
                    <span className="text-[16px] tabular-nums text-ink-muted">{pct(f.share)}%</span>
                  </p>
                  <Bar value={f.share * 100} delay={i * 40} className="mt-1.5" />
                </li>
              ))}
            </ul>
          )}
          {p.topGenres.length ? (
            <ul className="mt-6 flex flex-wrap gap-2">
              {p.topGenres.map((g) => (
                <li key={g.name} className="chip gap-1.5">
                  {g.name} <span className="font-normal text-ink-soft">{pct(g.share)}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[17px] text-ink-soft">No genre tags yet. YouTube only tags some songs, so try adding another playlist.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="eras-heading">
        <SectionHead id="eras-heading" title="Eras" caption={p.decadeSpread.length ? "Of the songs we have a release year for." : undefined} />
        {p.decadeSpread.length ? (
          <ul className="mt-6 flex h-[230px] items-end gap-2 sm:gap-4">
            {p.decadeSpread.map((d, i) => (
              <li key={d.decade} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                <span className="mb-1.5 text-center text-[15px] font-bold tabular-nums">{pct(d.share)}%</span>
                <span className={`block origin-bottom animate-grow-y rounded-t-art ${d.share === maxDecade ? "bg-accent" : "bg-ink/20"}`} style={{ height: `${Math.max(1.5, (d.share / maxDecade) * 74)}%`, animationDelay: `${i * 50}ms` }} />
                <span className="mt-2 text-center text-[15px] text-ink-muted sm:text-[16px]">{d.decade}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-[17px] text-ink-soft">We couldn&apos;t find release years for your songs yet.</p>
        )}
      </section>

      <div className="grid gap-x-14 gap-y-14 md:grid-cols-2">
        <section aria-labelledby="vibe-heading" className="min-w-0">
          <SectionHead id="vibe-heading" title={p.vibe.label} caption="Your vibe" />
          <p className="mt-3 max-w-[48ch] text-[18px] leading-snug text-ink-soft">{p.vibe.description}</p>
          {p.vibe.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {p.vibe.tags.map((t) => (
                <li key={t} className="chip">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </section>
        <Languages p={p} />
      </div>

      <p className="max-w-[70ch] text-[15px] text-ink-muted">{TUNEMATE_SCORE_NOTE}</p>
    </div>
  );
}
