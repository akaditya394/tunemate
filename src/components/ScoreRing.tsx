/** Match score: a coral arc that draws round to the score, with the number inside. */
export function ScoreRing({ score, size = 76 }: { score: number; size?: number; stroke?: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(score)));
  const sw = Math.max(4, size * 0.075);
  const r = size / 2 - sw / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  return (
    <div
      className="relative grid shrink-0 place-items-center rounded-full text-riso-red"
      style={{ width: size, height: size }}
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
      <div className="font-bold tabular-nums tracking-[-0.03em] text-ink" style={{ fontSize: size * 0.32 }}>
        {pct}
        {size >= 64 && <span style={{ fontSize: "0.6em" }}>%</span>}
      </div>
    </div>
  );
}

export { scoreLabel } from "@tunemate/core/taste/summary";
