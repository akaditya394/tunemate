/**
 * Match score as a rubber stamp: a red ring, slightly askew, with the number set big. The outer ring is a
 * meter that draws itself round to the score when it appears, so the compatibility reads at a glance.
 * (Kept the ScoreRing name so callers don't change.)
 */
export function ScoreRing({ score, size = 76 }: { score: number; size?: number; stroke?: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(score)));
  const sw = Math.max(2.5, size * 0.035);
  const r = size / 2 - sw / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  return (
    <div
      className="relative grid shrink-0 animate-stamp place-items-center rounded-full text-riso-red"
      style={{ width: size, height: size, boxShadow: `inset 0 0 0 ${sw * 2 + 2}px transparent, inset 0 0 0 ${sw * 2 + 3.5}px currentColor` }}
      role="img"
      aria-label={`${pct}% match`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth={sw} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="animate-draw"
          style={{ "--draw-from": c, "--draw-to": offset, animationDelay: "180ms" } as React.CSSProperties}
        />
      </svg>
      <div className="text-center leading-none">
        <div className="font-display tabular-nums" style={{ fontSize: size * 0.34 }}>
          {pct}
          <span style={{ fontSize: "0.55em" }}>%</span>
        </div>
        <div className="mt-[0.2em] font-mono font-semibold uppercase tracking-[0.18em]" style={{ fontSize: Math.max(size * 0.095, 7) }}>
          in tune
        </div>
      </div>
    </div>
  );
}

export function scoreLabel(score: number): string {
  if (score >= 85) return "Basically the same headphones";
  if (score >= 70) return "Would trust them with the aux";
  if (score >= 55) return "Solid mixtape material";
  if (score >= 40) return "A few crossover hits";
  return "Different stations, same radio";
}
