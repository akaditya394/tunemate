/**
 * A 0 to 100 score drawn as a playhead: how far through the bar you are is the score.
 * A score we couldn't work out shows an empty bar and a dash, never a guess.
 */
export function DialStrip({ label, value, left, right, hint, delay = 0 }: { label: string; value: number | null; left?: string; right?: string; hint?: string; delay?: number }) {
  const v = value === null ? null : Math.min(100, Math.max(0, value));
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className={`headline text-[19px] ${v === null ? "text-ink-muted" : ""}`}>{label}</span>
        <span className="text-[17px] font-bold tabular-nums">{v ?? "–"}</span>
      </div>
      <Bar value={v ?? 0} knob={v !== null} delay={delay} className="mt-3" {...(v === null ? {} : { label })} />
      {(left || right) && (
        <p className="mt-2 flex justify-between gap-4 text-[14px] text-ink-muted">
          <span>{left}</span>
          <span>{right}</span>
        </p>
      )}
      {hint && <p className="mt-1.5 max-w-[52ch] text-[15px] leading-snug text-ink-soft">{hint}</p>}
    </div>
  );
}

/** The bar on its own. With a `label` it's announced as a meter. */
export function Bar({ value, knob = false, delay = 0, className = "", label }: { value: number; knob?: boolean; delay?: number; className?: string; label?: string }) {
  return (
    <div
      className={`relative h-1 rounded-full bg-ink/15 ${className}`}
      {...(label ? { role: "meter", "aria-label": label, "aria-valuenow": value, "aria-valuemin": 0, "aria-valuemax": 100 } : { "aria-hidden": true })}
    >
      <span className="absolute inset-y-0 left-0 origin-left animate-grow-x rounded-full bg-accent" style={{ width: `${value}%`, animationDelay: `${delay}ms` }} />
      {knob && <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 animate-fade-in rounded-full bg-accent" style={{ left: `${Math.max(1.5, Math.min(98.5, value))}%`, animationDelay: `${delay + 260}ms` }} />}
    </div>
  );
}
