export { scoreLabel } from "@tunemate/core/taste/summary";

/** A match score, as a number. */
export function Score({ score, className = "text-[30px]" }: { score: number; className?: string }) {
  const n = Math.max(0, Math.min(100, Math.round(score)));
  return (
    <span className={`shrink-0 font-extrabold leading-none tracking-[-0.03em] tabular-nums ${className}`} role="img" aria-label={`${n}% match`}>
      {n}
      <span className="text-[0.62em]">%</span>
    </span>
  );
}
