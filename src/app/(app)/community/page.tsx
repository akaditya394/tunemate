import Link from "next/link";
import { Frame } from "@/components/Frame";
import { Shelf } from "@/components/Shelf";
import { Weave } from "@/components/Weave";
import { requireUser } from "@/lib/supabase/server";
import { getHub } from "@/server/services/feeds";
import { getFrontSongs } from "@/server/services/frontpage";
import { DiscoverHeader, SECTION_PAIR } from "@/app/(app)/community/DiscoverHeader";
import { CommunityTabs } from "./CommunityTabs";
import { hubTiles, type HubTile, type HubTileId } from "@tunemate/core/api/community";

/** Things people are doing together first, the reading matter last. */
const ORDER: HubTileId[] = ["today", "mixtapes", "corpse", "takes", "challenge", "bins", "weekly"];

/** Two wide tiles, three narrow, two wide: every section in its own colours. */
const PAIR: Record<HubTileId, number> = { ...SECTION_PAIR, challenge: SECTION_PAIR.challenges };

export default async function CommunityPage() {
  const [hub, common] = await Promise.all([getHub(await requireUser()), getFrontSongs()]);
  const songs = hub.songOfDay.songs;
  const ch = hub.challenge;
  const take = hub.latestTake;
  const href: Record<HubTileId, string> = {
    weekly: "/community/weekly",
    mixtapes: "/community/mixtapes",
    today: "/community/today",
    challenge: ch ? `/community/challenges/${ch.id}` : "/community/challenges",
    takes: take ? `/community/takes/${take.id}` : "/community/takes",
    bins: "/community/bins",
    corpse: "/community/corpse",
  };
  const admin = hub.openReports !== null;
  const openReports = hub.openReports;

  const tiles = hubTiles(hub).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

  return (
    <div>
      <DiscoverHeader page="hub" lines={["Discover"]} standfirst="Matching finds your people. This is where you actually swap songs with them." art={songs.map((s) => ({ url: s.art_url, seed: s.id }))} />
      <div className="pt-6">
        <CommunityTabs />
      </div>

      {songs.length > 0 && (
        <Shelf id="today-songs" title="Shared today" caption="Song of the Day" className="pt-10">
          {songs.map((s) => (
            <li key={s.id} className="group w-[42vw] max-w-[200px] md:w-[200px]">
              <Frame url={s.art_url} seed={s.title + s.artist} label={s.title} play={{ title: s.title, artist: s.artist }} className="w-full" />
              <p className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-snug">{s.title}</p>
              <p className="truncate text-[15px] text-ink-muted">{s.artist}</p>
            </li>
          ))}
        </Shelf>
      )}

      {common.length >= 6 && (
        <Shelf id="common-songs" title="Songs going round" caption="In more than one person's playlists" className="pt-10" queue>
          {common.map((s) => (
            <li key={s.art} className="group w-[38vw] max-w-[176px] md:w-[176px]">
              <Frame url={s.art} seed={s.title + s.artist} label={s.title} play={{ title: s.title, artist: s.artist }} className="w-full" />
              <p className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-snug">{s.title}</p>
              <p className="truncate text-[15px] text-ink-muted">{s.artist}</p>
            </li>
          ))}
        </Shelf>
      )}

      <ul className="mt-12 grid gap-2 md:grid-cols-6">
        {tiles.map((t: HubTile, i) => {
          const wide = i < 2 || i > 4;
          return (
            <li key={t.id} className={wide ? "md:col-span-3" : "md:col-span-2"}>
              <Link href={href[t.id]} className={`stock group flex h-full min-h-[210px] overflow-hidden md:min-h-[290px] ${wide ? "" : "md:flex-col-reverse"} pair-${PAIR[t.id]}`}>
                <span className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                  <span className="flex items-center gap-2.5 text-[16px] font-semibold">
                    {t.kicker}
                    {t.badge && <span className="bg-accent px-2.5 py-0.5 text-[15px] font-bold text-accent-on">{t.badge}</span>}
                  </span>
                  <span className={`display mt-auto line-clamp-3 break-words pt-6 text-[42px] ${wide ? "lg:text-[60px]" : "lg:text-[46px]"}`}>{t.title}</span>
                  <span className="mt-2 block max-w-[44ch] text-[16px] leading-snug text-ink-soft">{t.note}</span>
                </span>
                <span className={`block w-[24%] shrink-0 ${wide ? "md:w-[34%]" : "md:h-[84px] md:w-full"}`}>
                  <Weave seed={t.id} cols={wide ? 9 : 14} rows={wide ? 7 : 4} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {admin && (
        <Link href="/community/admin" className="btn-ghost mt-10 w-full">
          Moderation: {openReports ?? 0} open report{openReports === 1 ? "" : "s"}
        </Link>
      )}
    </div>
  );
}
