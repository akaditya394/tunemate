import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getHub } from "@/server/services/feeds";
import { PageHeader } from "@/components/PageHeader";
import { CoverArt } from "@/components/Art";
import { CommunityTabs } from "./CommunityTabs";
import { hubTiles, type HubTile, type HubTileId } from "@tunemate/core/api/community";

const LOOK: Record<HubTileId, { bg: string; dark?: boolean; wide?: boolean }> = {
  weekly: { bg: "bg-cream", wide: true },
  mixtapes: { bg: "bg-riso-pink" },
  today: { bg: "bg-riso-yellow" },
  challenge: { bg: "bg-riso-blue", dark: true },
  takes: { bg: "bg-riso-red", dark: true },
  bins: { bg: "bg-riso-green", dark: true },
  corpse: { bg: "bg-vinyl", dark: true },
};

export default async function CommunityPage() {
  const hub = await getHub(await requireUser());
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

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community"
        title={
          <>
            The <span className="text-riso-red">listening room</span>
          </>
        }
        standfirst="Matching finds your people. This is where you actually swap songs with them."
        scribble="come in, it's loud"
      />
      <CommunityTabs />

      <div className="grid gap-5 md:grid-cols-2">
        {hubTiles(hub).map((t: HubTile, i) => (
          <Tile key={t.id} href={href[t.id]} {...LOOK[t.id]} kicker={t.kicker} title={t.title} small={t.quote} delay={Math.max(0, i - 1) * 60}>
            {t.id === "today" && songs.length ? (
              <div className="flex items-center gap-3">
                <div className="flex -space-x-3">
                  {songs.slice(0, 5).map((s) => (
                    <CoverArt key={s.id} url={s.art_url} seed={s.title + s.artist} className="h-11 w-11 rounded-[2px] border-[1.5px] border-ink" />
                  ))}
                </div>
                <span className="font-serif text-[16px] italic">{t.note}</span>
              </div>
            ) : (
              <p className="font-serif text-[16px] italic">{t.note}</p>
            )}
            {t.badge && (
              <span className={`absolute right-4 top-4 -rotate-6 rounded-full border-[1.5px] border-ink px-2 font-mono text-[11px] font-bold text-vinyl ${t.id === "corpse" ? "bg-riso-yellow" : "bg-cream"}`}>{t.badge}</span>
            )}
          </Tile>
        ))}
      </div>

      {admin && (
        <Link href="/community/admin" className="block rounded-[4px] border-[1.5px] border-dashed border-ink p-4 text-center font-mono text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors duration-200 hover:bg-riso-yellow/40">
          Moderation · {openReports ?? 0} open report{openReports === 1 ? "" : "s"} →
        </Link>
      )}
    </div>
  );
}

function Tile({
  href,
  bg,
  kicker,
  title,
  children,
  dark = false,
  small = false,
  wide = false,
  delay,
}: {
  wide?: boolean;
  href: string;
  bg: string;
  kicker: string;
  title: string;
  children: React.ReactNode;
  dark?: boolean;
  small?: boolean;
  delay: number;
}) {
  return (
    <Link
      href={href}
      style={{ animationDelay: `${delay}ms` }}
      className={`group relative block animate-fade-up overflow-hidden rounded-[6px] ${wide ? "md:col-span-2" : ""} border-[1.5px] border-ink p-5 shadow-[4px_4px_0_rgb(var(--rule))] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[7px_7px_0_rgb(var(--rule))] ${bg} ${dark ? "text-cream" : "text-vinyl"}`}
    >
      <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden />
      <p className="relative font-mono text-[11px] font-bold uppercase tracking-[0.2em]">{kicker}</p>
      <h2 className={`headline relative mt-2 line-clamp-3 leading-[0.95] ${small ? "font-serif text-[24px] normal-case tracking-normal" : "text-[36px]"}`}>{title}</h2>
      <div className="relative mt-3">{children}</div>
      <span className="relative mt-4 inline-block font-mono text-[11px] font-bold uppercase tracking-wider transition-transform duration-300 group-hover:translate-x-1">Open →</span>
    </Link>
  );
}
