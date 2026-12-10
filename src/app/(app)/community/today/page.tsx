import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getSongsOfDay } from "@/server/services/feeds";
import { authorOf } from "@tunemate/core/api/community";
import { countBy } from "@tunemate/core/community/shared";
import { timeAgo } from "@tunemate/core/format";
import { deleteSongOfDay, deleteSongReply } from "@/app/actions/community";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { CoverArt } from "@/components/Art";
import { PlayLink, SongRow, Byline } from "@/components/community/SongCard";
import { ReactionBar } from "@/components/community/ReactionBar";
import { ReportButton } from "@/components/community/ReportButton";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../CommunityTabs";
import { SotdComposer, SendSongBack } from "./SotdForms";

function prettyDay(day: string, today: string) {
  if (day === today) return "Today";
  const y = new Date(Date.parse(today) - 86400_000).toISOString().slice(0, 10);
  if (day === y) return "Yesterday";
  return new Date(day + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export default async function SongOfTheDayPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const ctx = await requireUser();
  const { user } = ctx;
  const { day, today, sharedToday, days, posts: list, authors } = await getSongsOfDay(ctx, (await searchParams).day);
  const author = (id: string) => authorOf(authors, id);

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · Song of the day"
        title={
          <>
            Today&apos;s <span className="text-riso-red">needle drop</span>
          </>
        }
        standfirst="One song a day that says how you feel. Everyone gets one, so make it count."
        scribble="one a day ☀"
      />
      <CommunityTabs />

      {day === today &&
        (sharedToday ? (
          <p className="note-ok">You&apos;ve shared today&apos;s song. A new slot opens at midnight UTC.</p>
        ) : (
          <SotdComposer />
        ))}

      <nav aria-label="Previous days" className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map(([d, n]) => (
          <Link
            key={d}
            href={d === today ? "/community/today" : `/community/today?day=${d}`}
            aria-current={d === day ? "page" : undefined}
            className={`shrink-0 rounded-[4px] border-[1.5px] border-ink px-3 py-1.5 text-center transition duration-200 ease-out hover:-translate-y-px ${d === day ? "bg-ink text-paper-light" : "bg-paper-light"}`}
          >
            <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider">{prettyDay(d, today)}</span>
            <span className="block font-serif text-[12px] italic opacity-75">
              {n} song{n === 1 ? "" : "s"}
            </span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <EmptyState
          title={day === today ? "Nobody's pressed play yet" : "A quiet day"}
          body={day === today ? "Be the first to share a song today. It sets the tone for everyone else." : "No songs were shared on this day."}
          scribble={day === today ? "first track's yours" : "silence…"}
        />
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {list.map((p, i) => {
            const mine = p.user_id === user.id;
            const myReply = p.sotd_replies.find((r) => r.user_id === user.id);
            return (
              <li key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <article className="sheet overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <div className="group relative shrink-0">
                      <CoverArt url={p.art_url} seed={p.title + p.artist} className="h-28 w-28 rounded-[3px] border-[1.5px] border-ink sm:h-32 sm:w-32" />
                      <div className="absolute -bottom-2 -right-2">
                        <PlayLink song={p} big />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Byline author={author(p.user_id)} when={timeAgo(p.created_at)} />
                      <h3 className="headline mt-2 line-clamp-2 text-[26px] leading-[0.95]">{p.title}</h3>
                      <p className="truncate font-serif text-[15px] italic text-ink-muted">by {p.artist}</p>
                    </div>
                  </div>
                  {p.note && (
                    <p className="relative mx-4 mb-3 rounded-[10px] rounded-tl-[2px] bg-riso-yellow/35 px-3 py-2 font-serif text-[16px] leading-snug">
                      {p.note}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-ink/30 px-4 py-2.5">
                    <ReactionBar kind="sotd" targetId={p.id} counts={countBy(p.sotd_reactions)} mine={p.sotd_reactions.find((r) => r.user_id === user.id)?.emoji ?? null} />
                    {mine ? (
                      <ConfirmAction label="Delete" confirm="Delete today's song?" action={deleteSongOfDay.bind(null, p.id)} />
                    ) : (
                      <ReportButton type="song_of_day" targetId={p.id} />
                    )}
                  </div>
                  {(p.sotd_replies.length > 0 || (!mine && !myReply)) && (
                    <div className="space-y-2.5 border-t-[1.5px] border-ink bg-paper px-4 py-3">
                      {p.sotd_replies.length > 0 && (
                        <>
                          <p className="label mb-0">Songs sent back · {p.sotd_replies.length}</p>
                          <ul className="space-y-2.5">
                            {p.sotd_replies
                              .map((r) => (
                                <li key={r.id}>
                                  <SongRow song={r} size="sm">
                                    <p className="truncate font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                                      from {author(r.user_id).display_name}
                                      {r.user_id === user.id && (
                                        <>
                                          {" · "}
                                          <ConfirmAction label="remove" confirm="Remove?" action={deleteSongReply.bind(null, r.id)} />
                                        </>
                                      )}
                                    </p>
                                    {r.note && <p className="mt-0.5 font-serif text-[14px] italic leading-snug text-ink-soft">“{r.note}”</p>}
                                  </SongRow>
                                </li>
                              ))}
                          </ul>
                        </>
                      )}
                      {!mine && !myReply && <SendSongBack postId={p.id} toName={author(p.user_id).display_name} />}
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
