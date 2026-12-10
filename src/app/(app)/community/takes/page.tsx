import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getTakes } from "@/server/services/feeds";
import { authorOf, type Take } from "@tunemate/core/api/community";
import { timeAgo } from "@tunemate/core/format";
import { deleteHotTake } from "@/app/actions/community";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Byline } from "@/components/community/SongCard";
import { TakeVote } from "@/components/community/TakeCard";
import { ReportButton } from "@/components/community/ReportButton";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../CommunityTabs";
import { TakeComposer } from "./TakeComposer";

export type { Take };

export default async function HotTakesPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const sort = (await searchParams).sort === "popular" ? "popular" : "latest";
  const ctx = await requireUser();
  const { user } = ctx;
  const { takes: shown, myVotes, authors } = await getTakes(ctx, sort);

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · Musical hot takes"
        title={
          <>
            Fight me <span className="text-riso-red">(nicely)</span>
          </>
        }
        standfirst="Unpopular opinions, spicy rankings and the hills you'll die on. Agree, disagree, argue it out."
        scribble="🌶 spicy"
      />
      <CommunityTabs />
      <TakeComposer />

      <div className="flex items-center gap-2" role="tablist" aria-label="Sort">
        {(["latest", "popular"] as const).map((s) => (
          <Link
            key={s}
            href={s === "latest" ? "/community/takes" : "/community/takes?sort=popular"}
            role="tab"
            aria-selected={sort === s}
            className={`rounded-full border-[1.5px] border-ink px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors duration-200 ${sort === s ? "bg-ink text-paper-light" : "hover:bg-riso-yellow/50"}`}
          >
            {s === "latest" ? "Latest" : "🔥 Most popular"}
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No takes yet" body="Somebody has to say it first. Post the opinion you keep having to defend." scribble="crickets…" />
      ) : (
        <ul className="space-y-5">
          {shown.map((t, i) => {
            const a = authorOf(authors, t.user_id);
            return (
              <li key={t.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <article className="sheet p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Byline author={a} when={timeAgo(t.created_at)} />
                    {t.user_id === user.id ? (
                      <ConfirmAction label="Delete" confirm="Delete this take?" action={deleteHotTake.bind(null, t.id)} />
                    ) : (
                      <ReportButton type="hot_take" targetId={t.id} />
                    )}
                  </div>
                  {t.hidden && <p className="note-err mt-3">Hidden by a moderator. Only you can see it.</p>}
                  <Link href={`/community/takes/${t.id}`} className="group mt-3 block">
                    <p className="relative pl-7 font-serif text-[23px] font-medium leading-snug transition-colors duration-200 group-hover:text-riso-red sm:text-[26px]">
                      <span className="absolute left-0 top-0 font-display text-[40px] leading-none text-riso-red" aria-hidden>
                        “
                      </span>
                      {t.body}
                    </p>
                  </Link>
                  <div className="mt-4">
                    <TakeVote takeId={t.id} agree={t.agree_count} disagree={t.disagree_count} mine={t.id in myVotes ? myVotes[t.id] : null} commentCount={t.comment_count} />
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
