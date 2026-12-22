import { WEAVE_ROW, weave } from "@tunemate/core/tokens/tiles";

/** A tile of pattern in the current colour pair. The seed decides the pattern; `scores` turns each row into one score. */
export function Weave({ seed, scores, cols = 16, rows = 6, className = "", label }: { seed: string; scores?: number[]; cols?: number; rows?: number; className?: string; label?: string }) {
  return (
    <svg viewBox={`0 0 ${cols * 10} ${rows * WEAVE_ROW}`} preserveAspectRatio="xMidYMid slice" className={`weave ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {weave(seed, { cols, rows, scores }).map((d, i) => (
        <path key={i} d={d} style={{ animationDelay: `${i * 45}ms` }} />
      ))}
    </svg>
  );
}
