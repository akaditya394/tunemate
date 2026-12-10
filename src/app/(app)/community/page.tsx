import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getHub } from "@/server/services/feeds";
import { PageHeader } from "@/components/PageHeader";
import { CoverArt } from "@/components/Art";
import { CommunityTabs } from "./CommunityTabs";

export default async function CommunityPage() {
  const hub = await getHub(await requireUser());
  const turns = hub.corpseTurns;
  const unseen = hub.mixtapes.unseen;
  const tapes = hub.mixtapes.total;
  const songs = hub.songOfDay.songs;
  const ch = hub.challenge;
  const take = hub.latestTake;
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
        <Tile href="/community/weekly" bg="bg-cream" kicker="🗞️ TuneMate Weekly" title={hub.weekly ? `Issue No. ${String(hub.weekly.issue_no).padStart(2, "0")} is out` : "The first issue is coming"} wide delay={0}>
          <p className="font-serif text-[16px] italic">
            {hub.weekly ? "Last week's best songs, fights, finds and tapes, in one printed sheet." : "Every Monday, a zine made from what members did the week before."}
          </p>
        </Tile>

        <Tile href="/community/mixtapes" bg="bg-riso-pink" kicker="📼 Mixtape exchange" title="Make someone a tape" delay={0}>
          <p className="font-serif text-[16px] italic">
            {tapes ? `${tapes} tape${tapes === 1 ? "" : "s"} in your mailbox${unseen ? `, ${unseen} unplayed` : ""}.` : "Five to ten songs, a title and a note, for one of your matches."}
          </p>
          {unseen > 0 && <span className="absolute right-4 top-4 -rotate-6 rounded-full border-[1.5px] border-ink bg-cream px-2 font-mono text-[11px] font-bold text-vinyl">{unseen} new</span>}
        </Tile>

        <Tile href="/community/today" bg="bg-riso-yellow" kicker="☀️ Song of the day" title={hub.songOfDay.sharedToday ? "Today's songs" : "Your slot is open"} delay={60}>
          {songs.length ? (
            <div className="flex items-center gap-3">
              <div className="flex -space-x-3">
                {songs.slice(0, 5).map((s) => (
                  <CoverArt key={s.id} url={s.art_url} seed={s.title + s.artist} className="h-11 w-11 rounded-[2px] border-[1.5px] border-ink" />
                ))}
              </div>
              <span className="font-serif text-[16px] italic">
                {songs.length}
                {songs.length === 6 ? "+" : ""} shared today
              </span>
            </div>
          ) : (
            <p className="font-serif text-[16px] italic">Nobody has shared a song yet today. Go first.</p>
          )}
        </Tile>

        <Tile href={ch ? `/community/challenges/${ch.id}` : "/community/challenges"} bg="bg-riso-blue" kicker="🖐️ 5-song challenge" title={ch ? ch.title : "Between rounds"} dark delay={120}>
          <p className="font-serif text-[16px] italic">
            {ch ? `${ch.entries} entries so far · closes ${new Date(ch.ends_at).toLocaleDateString(undefined, { weekday: "long" })}` : "See past challenges and everyone's five."}
          </p>
        </Tile>

        <Tile href={take ? `/community/takes/${take.id}` : "/community/takes"} bg="bg-riso-red" kicker="🌶️ Hot takes" title={take ? `“${take.body}”` : "Say the unpopular thing"} dark small={Boolean(take)} delay={180}>
          <p className="font-serif text-[16px] italic">
            {take ? `${take.votes} votes · ${hub.takeCount} takes in total` : "Agree, disagree, argue it out."}
          </p>
        </Tile>

        <Tile href="/community/bins" bg="bg-riso-green" kicker="📦 Dusty bins" title="Dig for rare songs" dark delay={240}>
          <p className="font-serif text-[16px] italic">
            {hub.binCount ? `${hub.binCount} songs only one or two people here have. Owners stay anonymous.` : "Deep cuts and forgotten classics, once more people share playlists."}
          </p>
        </Tile>

        <Tile href="/community/corpse" bg="bg-vinyl" kicker="✂️ Exquisite corpse" title={turns ? "It's your turn" : "Pass the tape"} dark delay={300}>
          <p className="font-serif text-[16px] italic">
            {turns ? `${turns} chain${turns === 1 ? " is" : "s are"} waiting on your song.` : "A 10-song playlist made blind, one song each, revealed at the end."}
          </p>
          {turns > 0 && <span className="absolute right-4 top-4 -rotate-6 rounded-full border-[1.5px] border-ink bg-riso-yellow px-2 font-mono text-[11px] font-bold text-vinyl">your move</span>}
        </Tile>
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
