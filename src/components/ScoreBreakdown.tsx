import { WEIGHTS, type MatchDetails, type Signal } from "@tunemate/core/taste/scoring";

import { Bar } from "./DialStrip";

const LABELS: Record<Signal, string> = {
  artists: "Artists",
  tracks: "Same songs",
  genres: "Genres",
  decades: "Eras",
  languages: "Languages",
  style: "Listening style",
};

/**
 * "Why this score": the plain-language reasons plus how each signal contributed.
 * Signals that can't be compared (e.g. too few dated songs) are shown as skipped, not zero.
 */
export function ScoreBreakdown({ details, open = false }: { details: MatchDetails; open?: boolean }) {
  const signals = (Object.keys(WEIGHTS) as Signal[]).filter((s) => s in details.components);
  if (!signals.length && !details.reasons?.length) return null;

  return (
    <details className="group border-t border-ink pt-2" open={open}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-[18px] font-bold">
        <span aria-hidden className="inline-block transition-transform group-open:rotate-45">
          +
        </span>
        Why {details.score}%
      </summary>

      {details.highlight && <p className="mt-3 text-[17px]">{details.highlight}</p>}

      {!!details.reasons?.length && (
        <ul className="mt-2 text-[16px] text-ink-soft">
          {details.reasons.map((r) => (
            <li key={r} className="py-1">
              {r}
            </li>
          ))}
        </ul>
      )}

      {signals.length > 0 && (
        <dl className="mt-5 space-y-3.5">
          {signals.map((s) => {
            const v = details.components[s];
            const pct = v == null ? null : Math.round(v * 100);
            return (
              <div key={s} className={pct === null ? "opacity-60" : ""}>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[16px] font-semibold">{LABELS[s]}</dt>
                  <dd className="text-[15px] tabular-nums">
                    {pct === null ? "skipped" : pct} <span className="text-ink-muted">counts {Math.round(WEIGHTS[s] * 100)}%</span>
                  </dd>
                </div>
                <Bar value={pct ?? 0} className="mt-1.5" />
              </div>
            );
          })}
        </dl>
      )}
      <p className="mt-3 max-w-[60ch] text-[15px] text-ink-muted">
        Rare artists you share count for more than chart-toppers. Genres, eras and style only count when you&apos;re more alike than most people here. Skipped signals don&apos;t pull the score down. Based on playlists, not play counts.
      </p>
    </details>
  );
}
