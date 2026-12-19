import type { TasteProfile } from "@tunemate/core/taste/profile";
import { NOSTALGIA_YEARS } from "@tunemate/core/taste/profile";
import { writeBrief } from "@tunemate/core/taste/brief";
import { CoverArt } from "@/components/Art";
import { DialStrip } from "@/components/DialStrip";
import { DnaShareButton } from "./DnaShareButton";

const LANGUAGE_MIN_COVERAGE = 0.2;

/** Who you are as a listener, the four scores behind it, languages, and the songs you keep re-adding. */
export function DnaSection({ p, shareable }: { p: TasteProfile; shareable: boolean }) {
  if (p.version !== 2) return null;
  const { dna, personality } = p;
  const brief = writeBrief(p);
  const coverage = Math.round(p.languageCoverage * 100);
  const showLanguages = p.languageCoverage >= LANGUAGE_MIN_COVERAGE && p.languageSpread.length > 0;

  return (
    <section aria-labelledby="dna-heading" className="space-y-4">
      <h2 id="dna-heading" className="sr-only">
        Your musical DNA
      </h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-card bg-riso-yellow p-6 text-vinyl sm:p-8">
          <p className="text-[14px] font-semibold text-vinyl/70">Listening personality</p>
          <p className="headline mt-2 text-[40px] leading-[0.95] sm:text-[52px]">{personality.name}</p>
          <p className="mt-4 max-w-md text-xl leading-snug">{personality.reason}</p>
          {brief && (
            <div className="mt-5 max-w-md border-t border-vinyl/20 pt-4">
              <p className="text-[14px] font-semibold text-vinyl/70">Liner notes</p>
              <p className="mt-1.5 text-[16px] leading-relaxed">{brief}</p>
            </div>
          )}
          <div className="mt-auto pt-6">
            {shareable ? (
              <DnaShareButton name={personality.name} />
            ) : (
              <p className="text-[14px]">Your share card uses only playlists you haven&apos;t hidden. Unhide one to make a card.</p>
            )}
          </div>
        </div>

        <div className="sheet grid content-between gap-7 p-6 sm:p-8">
          <DialStrip label="Diversity" value={dna.diversity} left="one lane" right="everything" hint="How evenly your songs spread across genre families and different artists." />
          <DialStrip
            label="Exploration"
            value={dna.exploration}
            left="comfort zone"
            right="always digging"
            hint="Artists you have only one song by, plus how many eras and genres you reach."
            delay={60}
          />
          <DialStrip
            label="Nostalgia"
            value={dna.nostalgia}
            left="brand new"
            right="golden oldies"
            hint={
              dna.nostalgia === null
                ? "We need release years for at least 5 of your songs to work this out."
                : `Share of your dated songs released more than ${NOSTALGIA_YEARS} years ago.`
            }
            delay={120}
          />
          <DialStrip
            label="Niche"
            value={dna.niche}
            left="mainstream"
            right="underground"
            hint={
              dna.niche === null
                ? "Unlocks once more listeners join, because it compares your artists with everyone else's."
                : "Share of your artists that hardly anyone else on TuneMate has."
            }
            delay={180}
          />
        </div>
      </div>

      <div className="sheet flex flex-wrap items-baseline gap-x-6 gap-y-2 p-5 sm:px-8">
        <h3 className="text-[15px] font-semibold">Languages</h3>
        {showLanguages ? (
          <>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {p.languageSpread.slice(0, 5).map((l) => (
                <li key={l.language}>
                  {l.language} <span className="tabular-nums text-ink-muted">{Math.round(l.share * 100)}%</span>
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-ink-muted">Guessed from titles and genres for {coverage}% of your songs.</p>
          </>
        ) : (
          <p className="text-[14px] text-ink-soft">
            We can only tell the language of {coverage}% of your songs from their titles and genres, which isn&apos;t enough to call it.
          </p>
        )}
      </div>

      {p.repeatTracks.length > 0 && (
        <div className="sheet p-5 sm:p-8">
          <h3 className="headline text-[22px]">Shows up again and again</h3>
          <p className="mt-1.5 text-[14px] text-ink-soft">Songs you put in more than one playlist. That&apos;s a hint you love them, not a play count.</p>
          <ul className="mt-5 grid gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {p.repeatTracks.slice(0, 8).map((t) => (
              <li key={t.key} className="flex min-w-0 items-center gap-3">
                <CoverArt url={t.art} seed={t.key} className="h-12 w-12 shrink-0 rounded-art" />
                <span className="min-w-0 text-[15px] leading-tight">
                  <span className="block truncate font-semibold">{t.name}</span>
                  <span className="block truncate text-[14px] text-ink-muted">{t.artist}</span>
                </span>
                <span className="ml-auto text-[14px] font-semibold tabular-nums text-riso-red">×{t.appearances}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
