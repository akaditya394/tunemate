import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getSongsOfDay } from "@/server/services/feeds";
import { authorOf } from "@tunemate/core/api/community";
import { countBy } from "@tunemate/core/community/shared";
import { timeAgo } from "@tunemate/core/format";
import { deleteSongOfDay, deleteSongReply } from "@/app/actions/community";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { Weave } from "@/components/Weave";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { Frame } from "@/components/Frame";
import { SongRow, Byline } from "@/components/community/SongCard";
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
      <DiscoverHeader page="today"
        lines={["Song of","the day"]}
        standfirst="One song a day that says how you feel. Everyone gets one, so make it count."
      />
      <CommunityTabs />

      {day === today &&
        (sharedToday ? (
          <p className="note-ok">You&apos;ve shared today&apos;s song. A new slot opens at midnight UTC.</p>
        ) : (
          <SotdComposer />
        ))}

      <nav aria-label="Previous days" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto md:flex-wrap px-1 pb-1">
        {days.map(([d, n]) => (
          <Link
            key={d}
            href={d === today ? "/community/today" : `/community/today?day=${d}`}
            aria-current={d === day ? "page" : undefined}
            className={`chip gap-1.5 ${d === day ? "chip-on" : ""}`}
          >
            <span >{prettyDay(d, today)}</span>
            <span className="font-normal opacity-80">
              {n} song{n === 1 ? "" : "s"}
            </span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <EmptyState
          title={day === today ? "Nobody yet" : "A quiet day"}
          body={day === today ? "Be the first to share a song today. It sets the tone for everyone else." : "No songs were shared on this day."}
        />
      ) : (
        <ul data-queue className="grid items-start gap-x-6 gap-y-10 lg:grid-cols-2">
          {list.map((p, i) => {
            const mine = p.user_id === user.id;
            const myReply = p.sotd_replies.find((r) => r.user_id === user.id);
            return (
              <li key={p.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <article>
                  <div className={`stock group overflow-hidden p-5 pt-[60px] pair-${pairOf(p.user_id)}`}>
                    <span className="absolute inset-x-0 top-0 block h-10">
                      <Weave seed={p.user_id} cols={36} rows={3} />
                    </span>
                    <Byline author={author(p.user_id)} when={timeAgo(p.created_at)} />
                    <div className="mt-4 flex items-start gap-5">
                      <Frame url={p.art_url} seed={p.title + p.artist} label={p.title} play={{ title: p.title, artist: p.artist, url: p.url }} className="w-28 shrink-0 sm:w-40" />
                      <div className="min-w-0 flex-1">
                        <h3 className="display line-clamp-3 break-words text-[35px] sm:text-[44px]">{p.title}</h3>
                        <p className="mt-1 text-[17px] text-ink-soft">{p.artist}</p>
                        {p.note && <p className="mt-3 text-[17px] leading-snug">{p.note}</p>}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <ReactionBar kind="sotd" targetId={p.id} counts={countBy(p.sotd_reactions)} mine={p.sotd_reactions.find((r) => r.user_id === user.id)?.emoji ?? null} />
                    {mine ? (
                      <ConfirmAction label="Delete" confirm="Delete today's song?" action={deleteSongOfDay.bind(null, p.id)} />
                    ) : (
                      <ReportButton type="song_of_day" targetId={p.id} />
                    )}
                  </div>
                  {(p.sotd_replies.length > 0 || (!mine && !myReply)) && (
                    <div className="space-y-3 border-t border-ink pt-3">
                      {p.sotd_replies.length > 0 && (
                        <>
                          <p className="label mb-0">Songs sent back</p>
                          <ul className="space-y-2.5">
                            {p.sotd_replies
                              .map((r) => (
                                <li key={r.id}>
                                  <SongRow song={r} size="sm">
                                    <p className="truncate text-[15px] text-ink-muted">
                                      from {author(r.user_id).display_name}
                                      {r.user_id === user.id && (
                                        <>
                                          {", "}
                                          <ConfirmAction label="remove" confirm="Remove?" action={deleteSongReply.bind(null, r.id)} />
                                        </>
                                      )}
                                    </p>
                                    {r.note && <p className="mt-0.5 text-[15px] leading-snug text-ink-soft">“{r.note}”</p>}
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
