import { CoverArt } from "./Art";

export type ArtItem = { url: string | null | undefined; seed: string; alt?: string };

/**
 * Album art as a collage. Uses only the artwork it's given: the grid shrinks to fit (9 → 3x3, 4 → 2x2,
 * otherwise one cover) rather than padding with placeholders.
 *   grid   square collage, for heroes and covers
 *   strip  a row of covers in a thin band, for card headers
 *   fan    overlapping covers, for small inline previews
 */
export function ArtMosaic({
  items,
  variant = "grid",
  className = "",
  stagger = true,
}: {
  items: ArtItem[];
  variant?: "grid" | "strip" | "fan";
  className?: string;
  stagger?: boolean;
}) {
  const art = dedupe(items);
  if (!art.length) return null;

  if (variant === "fan") {
    return (
      <div className={`flex -space-x-3 ${className}`} aria-hidden>
        {art.slice(0, 5).map((a, i) => (
          <CoverArt
            key={a.seed + i}
            url={a.url}
            seed={a.seed}
            className="h-10 w-10 rounded-art border-[1.5px] border-paper shadow-lift transition-transform duration-300 ease-out first:rotate-[-4deg] hover:-translate-y-1"
          />
        ))}
      </div>
    );
  }

  if (variant === "strip") {
    const row = art.slice(0, 8);
    return (
      <div className={`grid overflow-hidden ${className}`} style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }} aria-hidden>
        {row.map((a, i) => (
          <div key={a.seed + i} className={stagger ? "animate-reveal" : ""} style={stagger ? { animationDelay: `${i * 45}ms` } : undefined}>
            <CoverArt url={a.url} seed={a.seed} className="aspect-square h-full w-full" />
          </div>
        ))}
      </div>
    );
  }

  const n = art.length >= 9 ? 9 : art.length >= 4 ? 4 : 1;
  const cols = n === 9 ? 3 : n === 4 ? 2 : 1;
  return (
    <div className={`grid gap-px overflow-hidden bg-ink/10 ${className}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {art.slice(0, n).map((a, i) => (
        <div key={a.seed + i} className={stagger ? "animate-reveal" : ""} style={stagger ? { animationDelay: `${i * 55}ms` } : undefined}>
          <CoverArt url={a.url} seed={a.seed} alt={a.alt} className="aspect-square h-full w-full" />
        </div>
      ))}
    </div>
  );
}

/** Same sleeve twice looks like a bug; keep the first of each image. */
function dedupe(items: ArtItem[]): ArtItem[] {
  const seen = new Set<string>();
  return items.filter((a) => {
    const k = a.url ?? `seed:${a.seed}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
