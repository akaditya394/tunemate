import { WEIGHTS, type MatchDetails, type Signal } from "@tunemate/core/taste/scoring";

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
    <details className="group mt-4 border-t-[1.5px] border-dashed border-ink pt-3" open={open}>
      <summary className="flex cursor-pointer list-none items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft hover:text-riso-red">
        <span aria-hidden className="inline-block transition-transform group-open:rotate-90">
          ▸
        </span>
        Why {details.score}%
      </summary>

      {details.highlight && <p className="mt-3 font-serif text-[16px] italic">{details.highlight}</p>}

      {!!details.reasons?.length && (
        <ul className="mt-2 space-y-1 text-[14px]">
          {details.reasons.map((r) => (
            <li key={r} className="flex gap-2">
              <span aria-hidden className="text-riso-green">
                ✓
              </span>
              {r}
            </li>
          ))}
        </ul>
      )}

      {signals.length > 0 && (
        <dl className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
          {signals.map((s) => {
            const v = details.components[s];
            const pct = v == null ? null : Math.round(v * 100);
            return (
              <div key={s} className="contents">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{LABELS[s]}</dt>
                <dd className="h-2.5 border-[1.5px] border-ink bg-paper-light">
                  {pct !== null && <div className="h-full bg-riso-blue" style={{ width: `${Math.max(pct, 2)}%` }} />}
                </dd>
                <dd className="w-16 text-right font-mono text-[11px] tabular-nums text-ink-muted">
                  {pct === null ? "skipped" : `${pct}`}
                  <span className="text-ink-muted/70"> ×{Math.round(WEIGHTS[s] * 100)}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      <p className="mt-2 text-[12px] text-ink-muted">
        Rare artists you share count for more than chart-toppers. Skipped signals don&apos;t pull the score down. Based on playlists, not play counts.
      </p>
    </details>
  );
}
