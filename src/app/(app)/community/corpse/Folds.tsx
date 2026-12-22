/** How far along a chain is: one mark per song. The next one breathes while the game is on. */
export function Folds({ taken, total = 10, next = false }: { taken: number; total?: number; next?: boolean }) {
  return (
    <span className="flex w-full items-center gap-1" role="img" aria-label={`${taken} of ${total} songs added`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i < taken ? "bg-accent" : next && i === taken ? "animate-pulse bg-ink/50" : "bg-ink/15"}`} />
      ))}
    </span>
  );
}
