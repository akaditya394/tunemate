/**
 * A 0–100 score on a small tuning scale, like the dial on People: the ticks light up to the needle.
 * A score we couldn't work out shows "—" and no needle, never a guess.
 */
export function DialStrip({ label, value, left, right, hint, delay = 0 }: { label: string; value: number | null; left?: string; right?: string; hint?: string; delay?: number }) {
  const v = value === null ? null : Math.min(100, Math.max(0, value));
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">{label}</span>
        <span className="headline text-[30px] leading-none tabular-nums">{v ?? "—"}</span>
      </div>
      <div
        className="relative mt-2 h-7"
        {...(v === null ? { "aria-hidden": true } : { role: "meter", "aria-label": label, "aria-valuenow": v, "aria-valuemin": 0, "aria-valuemax": 100 })}
      >
        <div className="strip-ticks absolute inset-x-0 bottom-0 h-4 opacity-25" />
        {v !== null && (
          <div className="absolute inset-0 animate-tune" style={{ animationDelay: `${delay}ms`, "--v": `${v}%` } as React.CSSProperties}>
            <div className="strip-ticks absolute inset-x-0 bottom-0 h-4" style={{ clipPath: "inset(0 calc(100% - var(--v)) 0 0)" }} />
            <span className="absolute inset-y-0 -ml-[2px] w-1 rounded-full bg-riso-red" style={{ left: "var(--v)" }} />
          </div>
        )}
      </div>
      {(left || right) && (
        <div className="mt-1.5 flex justify-between text-[13px] text-ink-muted">
          <span>{left}</span>
          <span>{right}</span>
        </div>
      )}
      {hint && <p className="mt-1.5 text-[14px] leading-snug text-ink-soft">{hint}</p>}
    </div>
  );
}
