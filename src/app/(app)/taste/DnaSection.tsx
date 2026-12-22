import type { TasteProfile } from "@tunemate/core/taste/profile";
import { NOSTALGIA_YEARS } from "@tunemate/core/taste/profile";
import { writeBrief } from "@tunemate/core/taste/brief";
import { Bar, DialStrip } from "@/components/DialStrip";
import { SectionHead } from "@/components/SectionHead";
import { Weave } from "@/components/Weave";
import { DnaShareButton } from "./DnaShareButton";

const LANGUAGE_MIN_COVERAGE = 0.2;

/** Who you are as a listener, and the paragraph about it. Profiles from before the DNA scores show their vibe. */
export function DnaIntro({ p, shareable, counts }: { p: TasteProfile; shareable: boolean; counts: string }) {
  const dna = p.version === 2;
  const brief = dna ? writeBrief(p) : null;
  return (
    <div className="span md:grid md:min-h-[520px] md:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] md:items-center">
      <div className="min-w-0 md:pr-12">
        <p className="text-[17px] font-semibold text-ink-soft">Your taste</p>
        <h1 className="display mt-2 text-[61px] sm:text-[93px] lg:text-[117px]">{dna ? p.personality.name : p.vibe.label}</h1>
        <p className="mt-4 max-w-[46ch] text-[19px] font-semibold leading-snug sm:text-[21px]">{dna ? p.personality.reason : p.vibe.description}</p>
        {brief && <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-ink-soft">{brief}</p>}
        <p className="mt-4 text-[16px] text-ink-soft">{counts}</p>
        {dna && (
          <div className="mt-6">
            {shareable ? <DnaShareButton name={p.personality.name} /> : <p className="max-w-[44ch] text-[15px] text-ink-soft">Your share card uses only playlists you haven&apos;t hidden. Unhide one to make a card.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/** The four scores behind it, and the pattern they make. */
export function DnaScores({ p, seed }: { p: TasteProfile; seed: string }) {
  if (p.version !== 2) return null;
  const { dna } = p;
  return (
    <section aria-labelledby="dna-heading">
      <SectionHead id="dna-heading" title="Your musical DNA" />
      <figure className="mt-6">
        <div className="h-[150px] sm:h-[210px]">
          <Weave seed={seed} cols={48} rows={4} scores={[dna.diversity, dna.exploration, dna.nostalgia, dna.niche].filter((n): n is number => n !== null)} label="Your pattern, drawn from your scores" />
        </div>
        <figcaption className="eyebrow mt-2">Drawn from your scores, one row each: the higher the score, the wider its bands.</figcaption>
      </figure>
      <div className="mt-9 grid gap-x-14 gap-y-10 md:grid-cols-2">
        <DialStrip label="Diversity" value={dna.diversity} left="One lane" right="Everything" hint="How evenly your songs spread across genre families and different artists." />
        <DialStrip label="Exploration" value={dna.exploration} left="Comfort zone" right="Always digging" hint="Artists you have only one song by, plus how many eras and genres you reach." delay={60} />
        <DialStrip
          label="Nostalgia"
          value={dna.nostalgia}
          left="Brand new"
          right="Golden oldies"
          hint={dna.nostalgia === null ? "We need release years for at least 5 of your songs to work this out." : `Share of your dated songs released more than ${NOSTALGIA_YEARS} years ago.`}
          delay={120}
        />
        <DialStrip
          label="Niche"
          value={dna.niche}
          left="Mainstream"
          right="Underground"
          hint={dna.niche === null ? "Unlocks once more listeners join, because it compares your artists with everyone else's." : "Share of your artists that hardly anyone else on TuneMate has."}
          delay={180}
        />
      </div>
    </section>
  );
}

export function Languages({ p }: { p: TasteProfile }) {
  if (p.version !== 2) return null;
  const coverage = Math.round(p.languageCoverage * 100);
  const enough = p.languageCoverage >= LANGUAGE_MIN_COVERAGE && p.languageSpread.length > 0;
  return (
    <section aria-labelledby="languages-heading" className="min-w-0">
      <SectionHead id="languages-heading" title="You listen in" caption={enough ? `Guessed from titles and genres for ${coverage}% of your songs.` : undefined} />
      {enough ? (
        <ul className="mt-5 space-y-4">
          {p.languageSpread.slice(0, 5).map((l, i) => (
            <li key={l.language}>
              <p className="flex items-baseline justify-between gap-4">
                <span className="text-[18px] font-bold">{l.language}</span>
                <span className="text-[16px] tabular-nums text-ink-muted">{Math.round(l.share * 100)}%</span>
              </p>
              <Bar value={l.share * 100} delay={i * 40} className="mt-1.5" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 max-w-[60ch] text-[17px] text-ink-soft">We can only tell the language of {coverage}% of your songs from their titles and genres, which isn&apos;t enough to call it.</p>
      )}
    </section>
  );
}
