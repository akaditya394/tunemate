import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { Avatar } from "@/components/Art";
import { ArtMosaic } from "@/components/ArtMosaic";
import { SectionHead } from "@/components/SectionHead";
import { DnaSection } from "./DnaSection";

// Order keeps neighbours in the stacked bar far apart in hue and lightness. The last one is "Other".
const SLICES = ["--riso-red", "--riso-yellow", "--riso-blue", "--riso-pink", "--riso-green", "--ink-faint"];
const slice = (name: string, i: number) => `rgb(var(${SLICES[name === "Other" ? 5 : i]}))`;
const pct = (share: number) => Math.round(share * 100);

/** Your taste, top to bottom. Presentational; the page loads the data. */
export function TasteView({ p, shareable = false }: { p: TasteProfile; shareable?: boolean }) {
  const topArtist = p.topArtists[0];
  const maxDecade = Math.max(...p.decadeSpread.map((d) => d.share), 0.01);
  const families = p.topFamilies.slice(0, 5);
  const other = Math.max(0, 1 - families.reduce((s, f) => s + f.share, 0));
  const mix = [...families, ...(families.length && other > 0.01 ? [{ name: "Other", share: other }] : [])];
  const cover = [
    ...p.topArtists.filter((a) => a.imageUrl).map((a) => ({ url: a.imageUrl, seed: a.key, alt: a.name })),
    ...(p.repeatTracks.length ? p.repeatTracks : Object.entries(p.tracks ?? {}).map(([key, t]) => ({ key, ...t })))
      .filter((t) => t.art)
      .map((t) => ({ url: t.art, seed: t.key, alt: `${t.name} by ${t.artist}` })),
  ];

  return (
    <div className="space-y-12">
      <header className="relative grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end">
        <div className="relative min-w-0">
          <h1 className="headline text-[44px] leading-[0.95] sm:text-[64px]">
            Your taste, <span className="text-riso-red">unwrapped</span>
          </h1>
          <p className="mt-4 max-w-md text-lg leading-snug text-ink-soft">Everything your playlists say about you, whether you like it or not.</p>
          <p className="mt-2 max-w-md text-[14px] text-ink-soft">{TUNEMATE_SCORE_NOTE}</p>
          <dl className="mt-6 flex gap-8">
            {(
              [
                ["Songs", p.trackCount],
                ["Artists", p.artistCount],
                ["Playlists", p.playlistCount],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-1 text-[14px] text-ink-muted">{label}</dt>
                <dd className="headline text-[32px] leading-none tabular-nums sm:text-[40px]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {cover.length >= 4 && <ArtMosaic items={cover} className="relative w-full max-w-[340px] rounded-card lg:ml-auto" />}
      </header>

      <DnaSection p={p} shareable={shareable} />

      <section aria-labelledby="vibe-heading" className="rounded-card bg-riso-blue p-6 text-cream sm:p-10">
        <p className="text-[14px] font-semibold text-cream/80">Your vibe</p>
        <h2 id="vibe-heading" className="headline mt-2 text-[40px] leading-[0.95] text-riso-yellow sm:text-[64px]">
          {p.vibe.label}
        </h2>
        <p className="mt-4 max-w-lg text-xl leading-snug">{p.vibe.description}</p>
        {p.vibe.tags.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {p.vibe.tags.map((t) => (
              <li key={t} className="rounded-full bg-cream/15 px-3.5 py-1.5 text-[14px] font-semibold">
                {t}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <section className="min-w-0" aria-labelledby="rotation-heading">
          <SectionHead id="rotation-heading" title="Heavy rotation" caption="By songs in your playlists" />
          {topArtist && (
            <div className="mt-5 flex items-center gap-5">
              <Avatar url={topArtist.imageUrl} name={topArtist.name} seed={topArtist.key} className="h-24 w-24 text-2xl" />
              <div className="min-w-0">
                <p className="headline break-words text-[32px] leading-none sm:text-[36px]">{topArtist.name}</p>
                <p className="mt-2 text-ink-soft">{Math.round(topArtist.count)} songs across your playlists</p>
              </div>
            </div>
          )}
          <ol className="mt-5" start={2}>
            {p.topArtists.slice(1, 8).map((a, i) => (
              <li key={a.key} className="flex items-center gap-3.5 py-2">
                <span className="w-5 text-[14px] tabular-nums text-ink-muted">{i + 2}</span>
                <Avatar url={a.imageUrl} name={a.name} seed={a.key} className="h-10 w-10 text-[13px]" />
                <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
                <span className="text-[14px] tabular-nums text-ink-muted">{Math.round(a.count)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="min-w-0" aria-labelledby="genre-heading">
          <SectionHead id="genre-heading" title="Genres" caption="Families first, then the tags inside them" />
          {mix.length > 0 && (
            <>
              <div className="mt-5 flex h-12 gap-[3px]" role="img" aria-label={mix.map((f) => `${f.name} ${pct(f.share)}%`).join(", ")}>
                {mix.map((f, i) => (
                  <span
                    key={f.name}
                    className="min-w-[4px] origin-left animate-grow-x rounded-[5px] first:rounded-l-2xl last:rounded-r-2xl"
                    style={{ flexGrow: f.share, flexBasis: 0, background: slice(f.name, i), animationDelay: `${i * 40}ms` }}
                  />
                ))}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
                {mix.map((f, i) => (
                  <li key={f.name} className="flex min-w-0 items-center gap-2.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: slice(f.name, i) }} aria-hidden />
                    <span className="truncate font-semibold capitalize">{f.name}</span>
                    <span className="ml-auto text-[14px] tabular-nums text-ink-muted">{pct(f.share)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {p.topGenres.length ? (
            <ul className="mt-7 space-y-3">
              {p.topGenres.map((g) => (
                <li key={g.name} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-[15px]">
                  <span className="truncate capitalize">{g.name}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden>
                    <span className="block h-full origin-left animate-grow-x rounded-full bg-ink" style={{ width: `${Math.max(g.share * 100, 2)}%` }} />
                  </span>
                  <span className="text-right text-[14px] tabular-nums text-ink-muted">{pct(g.share)}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[17px] text-ink-soft">No genre tags yet. YouTube only tags some songs, so try adding another playlist.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="eras-heading">
        <SectionHead id="eras-heading" title="Eras" caption="Share of your dated songs by release decade" />
        {p.decadeSpread.length ? (
          <div className="mt-6 flex h-56 items-end gap-2 sm:gap-4" role="img" aria-label={p.decadeSpread.map((d) => `${d.decade}: ${pct(d.share)}%`).join(", ")}>
            {p.decadeSpread.map((d, i) => {
              const top = d.share === maxDecade;
              return (
                <div key={d.decade} className="flex h-full flex-1 flex-col items-center justify-end">
                  <span className={`mb-1.5 text-[15px] font-semibold tabular-nums ${top ? "text-riso-red" : "text-ink-soft"}`}>{pct(d.share)}%</span>
                  <div
                    className={`w-full max-w-28 origin-bottom animate-grow-y rounded-t-xl ${top ? "bg-riso-red" : "bg-ink/20"}`}
                    style={{ height: `${Math.max((d.share / maxDecade) * 78, 2)}%`, animationDelay: `${i * 40}ms` }}
                  />
                  <span className="mt-2 text-[14px] text-ink-muted sm:text-[16px]">{d.decade}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-[17px] text-ink-soft">We couldn&apos;t find release years for your songs yet.</p>
        )}
      </section>
    </div>
  );
}
