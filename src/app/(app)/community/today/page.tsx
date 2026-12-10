import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { countBy, utcDay, type SongSnap } from "@tunemate/core/community/shared";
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

type Reply = SongSnap & { id: string; user_id: string; note: string | null; created_at: string };
type Post = SongSnap & {
  id: string;
  user_id: string;
  day: string;
  note: string | null;
  created_at: string;
  sotd_reactions: { user_id: string; emoji: string }[];
  sotd_replies: Reply[];
};

const SELECT = "id, user_id, day, track_id, title, artist, art_url, url, note, created_at, sotd_reactions(user_id, emoji), sotd_replies(id, user_id, track_id, title, artist, art_url, url, note, created_at)";

function prettyDay(day: string, today: string) {
  if (day === today) return "Today";
  const y = new Date(Date.parse(today) - 86400_000).toISOString().slice(0, 10);
  if (day === y) return "Yesterday";
  return new Date(day + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export default async function SongOfTheDayPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { supabase, user } = await requireUser();
  const today = utcDay();
  const requested = (await searchParams).day;
  const day = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today ? requested : today;

  const [{ data: posts }, { data: mineToday }, { data: recentDays }] = await Promise.all([
    supabase.from("song_of_day").select(SELECT).eq("day", day).order("created_at", { ascending: false }).limit(100).returns<Post[]>(),
    supabase.from("song_of_day").select("id").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase.from("song_of_day").select("day").gte("day", new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10)).order("day", { ascending: false }).limit(1000),
  ]);

  const dayCounts = new Map<string, number>();
  (recentDays ?? []).forEach((r) => dayCounts.set(r.day, (dayCounts.get(r.day) ?? 0) + 1));
  if (!dayCounts.has(today)) dayCounts.set(today, 0);
  const days = [...dayCounts.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);

  const list = posts ?? [];
  const authors = await loadAuthors(user.id, list.flatMap((p) => [p.user_id, ...p.sotd_replies.map((r) => r.user_id)]));
  const author = (id: string) => authors.get(id) ?? unknownAuthor(id);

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
        (mineToday ? (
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
                            {[...p.sotd_replies]
                              .sort((a, b) => a.created_at.localeCompare(b.created_at))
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
