import type { TasteProfile } from "@tunemate/core/taste/profile";
import { NOSTALGIA_YEARS } from "@tunemate/core/taste/profile";
import { writeBrief } from "@tunemate/core/taste/brief";
import { CoverArt } from "@/components/Art";
import { DnaShareButton } from "./DnaShareButton";
import { Radar } from "./Charts";

const LANGUAGE_MIN_COVERAGE = 0.2;

function Meter({
  label,
  value,
  left,
  right,
  explain,
  empty,
  color,
}: {
  label: string;
  value: number | null;
  left: string;
  right: string;
  explain: string;
  empty: string;
  color: string;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em]">{label}</span>
        <span className="headline text-3xl tabular-nums">{value === null ? "—" : value}</span>
      </div>
      {value === null ? (
        <div className="mt-1.5 h-4 border-[1.5px] border-dashed border-ink-muted" aria-hidden />
      ) : (
        <div
          className="relative mt-1.5 h-4 border-[1.5px] border-ink bg-paper-light"
          role="meter"
          aria-label={label}
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full origin-left animate-grow-x border-r-[1.5px] border-ink ${color}`} style={{ width: `${Math.max(value, 2)}%`, animationDelay: "250ms" }} />
        </div>
      )}
      <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <p className="mt-1.5 text-[13px] leading-snug text-ink-soft">{value === null ? empty : explain}</p>
    </div>
  );
}

export function DnaSection({ p, shareable, no }: { p: TasteProfile; shareable: boolean; no?: string }) {
  if (p.version !== 2) return null;
  const { dna, personality } = p;
  const brief = writeBrief(p);
  const showLanguages = p.languageCoverage >= LANGUAGE_MIN_COVERAGE && p.languageSpread.length > 0;

  return (
    <section aria-labelledby="dna-heading" className="sheet overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-[1.5px] border-ink px-5 py-4 sm:px-8">
        <div>
          {no && <p className="section-no mb-1">{no}</p>}
          <h2 id="dna-heading" className="headline text-[36px] sm:text-[44px]">
            Your musical DNA
          </h2>
        </div>
        <span className="eyebrow pb-1">
          from {p.playlistCount} playlist{p.playlistCount === 1 ? "" : "s"} · {p.trackCount} songs
        </span>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Personality */}
        <div className="relative overflow-hidden border-b-[1.5px] border-ink bg-riso-yellow p-6 sm:p-8 lg:border-b-0 lg:border-r-[1.5px]">
          <div className="halftone absolute inset-0 opacity-20" aria-hidden />
          <div className="relative">
            <p className="kicker">Listening personality</p>
            <p className="headline mt-3 text-[44px] leading-[0.92] sm:text-[60px]">
              <span aria-hidden className="mb-2 block w-fit -rotate-6 text-[48px] sm:text-[56px]">
                {personality.emoji}
              </span>
              {personality.name}
            </p>
            <p className="mt-4 max-w-md font-serif text-xl italic leading-snug">{personality.reason}</p>
            {brief && (
              <div className="mt-5 max-w-md border-t-[1.5px] border-ink/30 pt-4">
                <p className="kicker">Liner notes</p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink">{brief}</p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {shareable ? (
                <DnaShareButton name={personality.name} />
              ) : (
                <p className="text-[13px] text-ink-soft">Your share card uses only playlists you haven&apos;t hidden. Unhide one to make a card.</p>
              )}
            </div>
          </div>
        </div>

        {/* Scores: the shape at a glance, then each meter explained */}
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex justify-center text-ink">
            <Radar
              axes={[
                { label: "Diversity", value: dna.diversity },
                { label: "Exploration", value: dna.exploration },
                { label: "Nostalgia", value: dna.nostalgia },
                { label: "Niche", value: dna.niche },
              ]}
            />
          </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <Meter
            label="Diversity"
            value={dna.diversity}
            left="one lane"
            right="everything"
            color="bg-riso-blue"
            explain="How evenly your songs spread across genre families and different artists."
            empty=""
          />
          <Meter
            label="Exploration"
            value={dna.exploration}
            left="comfort zone"
            right="always digging"
            color="bg-riso-green"
            explain="Artists you have only one song by, plus how many eras and genres you reach."
            empty=""
          />
          <Meter
            label="Nostalgia"
            value={dna.nostalgia}
            left="brand new"
            right="golden oldies"
            color="bg-riso-pink"
            explain={`Share of your dated songs released more than ${NOSTALGIA_YEARS} years ago.`}
            empty="We need release years for at least 5 of your songs to work this out."
          />
          <Meter
            label="Niche"
            value={dna.niche}
            left="mainstream"
            right="underground"
            color="bg-riso-red"
            explain="Share of your artists that hardly anyone else on TuneMate has."
            empty="Unlocks once more listeners join, because it compares your artists with everyone else's."
          />
        </div>
        </div>
      </div>

      <div className="grid border-t-[1.5px] border-ink sm:grid-cols-3">
        <div className="min-w-0 p-5 sm:border-r-[1.5px] sm:border-ink">
          <p className="kicker">Genre families</p>
          <ul className="mt-3 space-y-1.5">
            {p.topFamilies.slice(0, 5).map((f) => (
              <li key={f.name} className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold capitalize">{f.name}</span>
                <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(f.share * 100)}%</span>
              </li>
            ))}
            {!p.topFamilies.length && <li className="text-[13px] text-ink-soft">No genre tags on these songs yet.</li>}
          </ul>
        </div>
        <div className="min-w-0 border-t-[1.5px] border-ink p-5 sm:border-r-[1.5px] sm:border-t-0">
          <p className="kicker">Decades</p>
          <ul className="mt-3 space-y-1.5">
            {[...p.decadeSpread]
              .sort((a, b) => b.share - a.share)
              .slice(0, 5)
              .map((d) => (
                <li key={d.decade} className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{d.decade}</span>
                  <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(d.share * 100)}%</span>
                </li>
              ))}
            {!p.decadeSpread.length && <li className="text-[13px] text-ink-soft">No release years found yet.</li>}
          </ul>
        </div>
        <div className="min-w-0 border-t-[1.5px] border-ink p-5 sm:border-t-0">
          <p className="kicker">Languages</p>
          {showLanguages ? (
            <>
              <ul className="mt-3 space-y-1.5">
                {p.languageSpread.slice(0, 5).map((l) => (
                  <li key={l.language} className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{l.language}</span>
                    <span className="font-mono text-[12px] tabular-nums text-ink-muted">{Math.round(l.share * 100)}%</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12px] text-ink-muted">
                Guessed from titles and genres for {Math.round(p.languageCoverage * 100)}% of your songs.
              </p>
            </>
          ) : (
            <p className="mt-3 text-[13px] text-ink-soft">
              We can only tell the language of {Math.round(p.languageCoverage * 100)}% of your songs from their titles and genres, which isn&apos;t
              enough to call it.
            </p>
          )}
        </div>
      </div>

      {p.repeatTracks.length > 0 && (
        <div className="border-t-[1.5px] border-ink p-5">
          <p className="kicker">Shows up again and again</p>
          <p className="mt-1 text-[13px] text-ink-soft">Songs you put in more than one playlist. That&apos;s a hint you love them, not a play count.</p>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {p.repeatTracks.slice(0, 8).map((t, i) => (
              <li key={t.key} className="flex min-w-0 animate-fade-up items-center gap-2.5" style={{ animationDelay: `${i * 50}ms` }}>
                <CoverArt url={t.art} seed={t.key} className="h-11 w-11 shrink-0 rounded-art shadow-lift" />
                <span className="min-w-0 text-[13px] leading-tight">
                  <span className="block truncate font-semibold">{t.name}</span>
                  <span className="block truncate text-ink-muted">{t.artist}</span>
                </span>
                <span className="ml-auto font-mono text-[11px] font-semibold text-riso-red">×{t.appearances}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
