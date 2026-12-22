import type { ArtItem } from "@/components/ArtMosaic";
import { PageHeader } from "@/components/PageHeader";
import { getFrontSongs } from "@/server/services/frontpage";

/** Each corner of Discover has its own colours. */
export const SECTION_PAIR = { hub: 1, mixtapes: 0, today: 5, takes: 0, challenges: 4, bins: 3, corpse: 2, weekly: 1 } as const;

const PAGES = ["hub", "mixtapes", "today", "takes", "challenges", "bins", "corpse", "weekly"] as const;

/** A Discover page's header. With no artwork of its own it borrows two covers people here share, different ones on each page. */
export async function DiscoverHeader({ page, art = [], ...rest }: { page: (typeof PAGES)[number]; lines: string[]; standfirst?: React.ReactNode; children?: React.ReactNode; art?: ArtItem[] }) {
  if (art.some((a) => a.url)) return <PageHeader art={art} pair={SECTION_PAIR[page]} {...rest} />;
  const songs = await getFrontSongs();
  const at = PAGES.indexOf(page) * 2;
  const borrowed = songs.length ? [songs[at % songs.length]!, songs[(at + 1) % songs.length]!] : [];
  return <PageHeader art={borrowed.map((s) => ({ url: s.art, seed: s.title }))} pair={SECTION_PAIR[page]} {...rest} />;
}
