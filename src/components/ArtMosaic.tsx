export type ArtItem = { url: string | null | undefined; seed: string; alt?: string };

/** The same picture twice looks like a bug; keep the first of each. */
export function dedupe(items: ArtItem[]): ArtItem[] {
  const seen = new Set<string>();
  return items.filter((a) => {
    const k = a.url ?? `seed:${a.seed}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
