import type { TasteProfile } from "@tunemate/core/taste/profile";
import { Avatar } from "@/components/Art";
import { ArtMosaic } from "@/components/ArtMosaic";
import { ArtGlow } from "@/components/ArtGlow";
import { SectionHead } from "@/components/SectionHead";
import { DnaSection } from "./DnaSection";
import { Donut, sliceColor } from "./Charts";

const STRIPES = "repeating-linear-gradient(-45deg, rgb(var(--riso-red)) 0 6px, rgb(var(--riso-red-dark)) 6px 8px)";

/** The listening report: a cover, then numbered sections. Presentational; the page loads the data. */
export function TasteView({ p, shareable = false }: { p: TasteProfile; shareable?: boolean }) {
  const topArtist = p.topArtists[0];
  const maxDecade = Math.max(...p.decadeSpread.map((d) => d.share), 0.01);
  const families = p.topFamilies.slice(0, 5);
  const otherFamilies = Math.max(0, 1 - families.reduce((s, f) => s + f.share, 0));
  const cover = [
    ...p.topArtists.filter((a) => a.imageUrl).map((a) => ({ url: a.imageUrl, seed: a.key, alt: a.name })),
    ...(p.repeatTracks.length ? p.repeatTracks : Object.entries(p.tracks ?? {}).map(([key, t]) => ({ key, ...t })))
      .filter((t) => t.art)
      .map((t) => ({ url: t.art, seed: t.key, alt: `${t.name} by ${t.artist}` })),
  ];
  const updated = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  let no = 0;
  const next = () => String(++no).padStart(2, "0");

  return (
    <div className="space-y-14">
      {/* Report cover */}
      <header className="relative grid gap-8 overflow-hidden border-b-[1.5px] border-ink pb-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end">
        <ArtGlow url={cover[0]?.url} x="85%" y="30%" />
        <div className="relative min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="kicker">Liner notes</p>
            <span className="eyebrow">A listening report · {updated}</span>
          </div>
          <h1 className="headline mt-3 text-[54px] leading-[0.86] sm:text-[84px]">
            Your taste,
            <br />
            <span className="text-riso-red">unwrapped</span>
          </h1>
          <p className="mt-4 max-w-md font-serif text-lg italic leading-snug text-ink-soft">Everything your playlists say about you, whether you like it or not.</p>
          <dl className="mt-7 grid max-w-md grid-cols-3 divide-x-[1.5px] divide-ink border-y-[1.5px] border-ink">
            {(
              [
                ["Playlists", p.playlistCount],
                ["Songs", p.trackCount],
                ["Artists", p.artistCount],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="px-3 py-3 first:pl-0">
                <dd className="headline text-[38px] leading-none tabular-nums sm:text-5xl">{value}</dd>
                <dt className="eyebrow mt-1">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        {cover.length >= 4 && (
          <div className="relative mx-auto w-full max-w-[340px] lg:mr-0">
            <ArtMosaic items={cover} className="rounded-art shadow-art" />
            <p className="mt-2 text-right font-hand text-lg text-riso-blue">the sound of you, roughly</p>
          </div>
        )}
      </header>

      {p.version === 2 && <DnaSection p={p} shareable={shareable} no={next()} />}

      {/* Vibe poster: a printed insert */}
      <section aria-label="Your vibe" className="relative overflow-hidden rounded-card border-[1.5px] border-ink bg-riso-blue text-paper-light">
        <div className="halftone absolute inset-0 opacity-30" aria-hidden />
        <div className="relative p-6 sm:p-10">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-riso-yellow">{next()} · Your vibe, as diagnosed</p>
          <h2 className="headline mt-3 text-[56px] text-riso-yellow sm:text-[92px]">
            <span aria-hidden className="mr-2 inline-block -rotate-6 not-italic">
              {p.vibe.emoji}
            </span>
            {p.vibe.label}
          </h2>
          <p className="mt-3 max-w-lg font-serif text-xl italic leading-snug">{p.vibe.description}</p>
          {p.vibe.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {p.vibe.tags.map((t, i) => (
                <span
                  key={t}
                  className="border-[1.5px] border-ink bg-paper-light px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink"
                  style={{ transform: `rotate(${[-3, 2, -1, 3, -2][i % 5]}deg)` }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        {/* Heavy rotation */}
        <section className="min-w-0" aria-labelledby="rotation-heading">
          <SectionHead no={next()} id="rotation-heading" title="Heavy rotation" caption="By songs in your playlists" />
          {topArtist && (
            <div className="relative mt-6 flex items-center gap-5">
              <Avatar url={topArtist.imageUrl} name={topArtist.name} seed={topArtist.key} className="h-24 w-24 text-2xl shadow-art sm:h-28 sm:w-28" />
              <div className="min-w-0">
                <div className="kicker">No. 1 on repeat</div>
                <div className="headline mt-1 break-words text-[34px] leading-[0.95] sm:text-[44px]">{topArtist.name}</div>
                <div className="font-serif italic text-ink-soft">{Math.round(topArtist.count)} songs across your playlists</div>
              </div>
              <span className="absolute -top-3 right-0 rotate-6 font-hand text-xl font-bold text-riso-blue">obsessed much?</span>
            </div>
          )}
          <ol className="mt-5">
            {p.topArtists.slice(1, 8).map((a, i) => (
              <li key={a.key} className="flex items-center gap-3 border-b border-ink/15 py-2 transition-colors duration-200 hover:bg-ink/[0.03]">
                <span className="w-6 font-mono text-[12px] font-semibold tabular-nums text-ink-muted">{String(i + 2).padStart(2, "0")}</span>
                <Avatar url={a.imageUrl} name={a.name} seed={a.key} className="h-9 w-9 text-xs" />
                <span className="truncate font-semibold">{a.name}</span>
                <span className="rule-dashed mx-1 flex-1 opacity-30" aria-hidden />
                <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(a.count)}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Genres */}
        <section className="min-w-0" aria-labelledby="genre-heading">
          <SectionHead no={next()} id="genre-heading" title="Genre breakdown" caption="Families, then the tags inside them" />
          {families.length ? (
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <Donut
                slices={[...families, ...(otherFamilies > 0.01 ? [{ name: "other", share: otherFamilies }] : [])].map((f) => ({ label: f.name, share: f.share }))}
                label={
                  <div>
                    <p className="headline text-3xl leading-none">{Math.round(families[0].share * 100)}%</p>
                    <p className="eyebrow mt-1 max-w-[90px] capitalize">{families[0].name}</p>
                  </div>
                }
              />
              <ul className="w-full min-w-0 space-y-1.5">
                {families.map((f, i) => (
                  <li key={f.name} className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: sliceColor(i) }} aria-hidden />
                    <span className="truncate font-semibold capitalize">{f.name}</span>
                    <span className="rule-dashed mx-1 flex-1 opacity-30" aria-hidden />
                    <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(f.share * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {p.topGenres.length ? (
            <ul className="mt-7 space-y-3.5">
              {p.topGenres.map((g, i) => (
                <li key={g.name}>
                  <div className="mb-1 flex items-baseline justify-between">
                    <span className="text-[15px] font-semibold capitalize">{g.name}</span>
                    <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(g.share * 100)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-ink/[0.07]">
                    <div
                      className="h-full origin-left animate-grow-x rounded-full"
                      style={{ width: `${Math.max(g.share * 100, 3)}%`, background: STRIPES, animationDelay: `${200 + i * 70}ms` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 font-serif text-[17px] italic text-ink-soft">No genre tags yet. YouTube only tags some songs, so try adding another playlist.</p>
          )}
        </section>
      </div>

      {/* Eras, drawn as crate dividers */}
      <section aria-labelledby="eras-heading">
        <SectionHead no={next()} id="eras-heading" title="Your eras" caption="Share of your dated songs by release decade" />
        {p.decadeSpread.length ? (
          <div className="mt-8 flex h-60 items-end gap-2 sm:gap-4" role="img" aria-label={p.decadeSpread.map((d) => `${d.decade}: ${Math.round(d.share * 100)}%`).join(", ")}>
            {p.decadeSpread.map((d, i) => {
              const top = d.share === maxDecade;
              return (
                <div key={d.decade} className="group flex h-full flex-1 flex-col items-center justify-end">
                  <span className={`mb-1 font-mono text-[11px] font-semibold tabular-nums ${top ? "text-riso-red" : "text-ink-soft"}`}>{Math.round(d.share * 100)}%</span>
                  <div
                    className={`relative w-full max-w-20 origin-bottom animate-grow-y rounded-t-[10px] border-[1.5px] border-b-0 border-ink transition-[filter] duration-300 group-hover:brightness-110 ${top ? "bg-riso-red" : "bg-riso-yellow"}`}
                    style={{ height: `${Math.max((d.share / maxDecade) * 80, 4)}%`, animationDelay: `${150 + i * 80}ms` }}
                  >
                    <div className="halftone absolute inset-0 rounded-t-[10px] opacity-50" />
                  </div>
                  <span className="w-full max-w-20 border-t-[1.5px] border-ink pt-1.5 text-center font-display text-lg">{d.decade}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 font-serif text-[17px] italic text-ink-soft">We couldn&apos;t find release years for your songs yet.</p>
        )}
      </section>
    </div>
  );
}
