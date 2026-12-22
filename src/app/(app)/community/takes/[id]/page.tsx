import Link from "next/link";
import { glowFor } from "@tunemate/core/tokens/stage";
import { glowVars } from "@/lib/inks";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { getTake } from "@/server/services/feeds";
import { authorOf, type TakeComment as Comment } from "@tunemate/core/api/community";
import { timeAgo } from "@tunemate/core/format";
import { deleteHotTake, deleteTakeComment } from "@/app/actions/community";
import { Avatar } from "@/components/Art";
import { Byline } from "@/components/community/SongCard";
import { TakeVote } from "@/components/community/TakeCard";
import { ReportButton } from "@/components/community/ReportButton";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommentForm } from "@/components/community/CommentForm";
import { ReplyToggle } from "./ReplyToggle";

export default async function TakePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireUser();
  const { user } = ctx;
  const thread = await getTake(ctx, id);
  if (!thread) notFound();
  const { take, comments: list, myVote, authors } = thread;
  const author = (uid: string) => authorOf(authors, uid);
  const top = list.filter((c) => !c.parent_id);
  const replies = (pid: string) => list.filter((c) => c.parent_id === pid);
  const opId = take.user_id;

  const bubble = (c: Comment, isReply: boolean) => {
    const a = author(c.user_id);
    const isOp = c.user_id === opId;
    return (
      <div className="flex gap-2.5">
        <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className={isReply ? "h-7 w-7 text-[15px]" : "h-9 w-9 text-[15px]"} />
        <div className="min-w-0 flex-1">
          <div className={`max-w-full border-t border-ink pt-1.5 ${isOp ? "border-t-[4px] !border-[rgb(var(--accent))]" : ""}`}>
            <p className="text-[15px] font-semibold">
              {a.linkable ? (
                <Link href={`/u/${a.id}`} className="hover:text-accent">
                  {a.display_name}
                </Link>
              ) : (
                a.display_name
              )}
              {isOp && <span className="ml-1.5 rounded-full bg-ink/10 px-2 py-px text-[14px]">OP</span>}
            </p>
            {c.hidden && <p className="text-[15px] text-accent">Hidden by a moderator</p>}
            <p className="whitespace-pre-wrap break-words text-[17px] leading-snug">{c.body}</p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <span className="text-[15px] text-ink-muted">{timeAgo(c.created_at)}</span>
            <ReplyToggle takeId={id} parentId={c.id} name={a.display_name} />
            {c.user_id === user.id ? (
              <ConfirmAction label="Delete" confirm="Delete?" action={deleteTakeComment.bind(null, c.id, id)} />
            ) : (
              <ReportButton type="hot_take_comment" targetId={c.id} />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-10">
      <article className="stock bleed top pb-9" style={glowVars(glowFor(take.user_id))}>
        <Link href="/community/takes" className="link mb-6 inline-block text-[16px]">
          All hot takes
        </Link>
        <div className="flex items-center justify-between gap-2">
          <Byline author={author(take.user_id)} when={timeAgo(take.created_at)} />
          {take.user_id === user.id ? (
            <ConfirmAction label="Delete" confirm="Delete this take?" action={deleteHotTake.bind(null, id)} redirectTo="/community/takes" />
          ) : (
            <ReportButton type="hot_take" targetId={id} />
          )}
        </div>
        {take.hidden && <p className="note-err mt-3">Hidden by a moderator. Only you can see it.</p>}
        <h1 className={`headline mt-6 break-words ${take.body.length > 110 ? "text-[26px] sm:text-[34px]" : "text-[32px] sm:text-[46px]"}`}>
          {take.body}
        </h1>
        <div className="mt-8 max-w-[760px]">
          <TakeVote takeId={id} agree={take.agree_count} disagree={take.disagree_count} mine={myVote} commentCount={take.comment_count} showCommentsLink={false} />
        </div>
      </article>

      <section className="max-w-[760px] space-y-5">
        <h2 className="display text-[26px] sm:text-[32px]">The argument</h2>
        <CommentForm kind="take" targetId={id} placeholder="Agree? Disagree? Say why…" />
        {top.length === 0 ? (
          <p className="text-[18px] text-ink-muted">No one&apos;s weighed in yet. Start the debate.</p>
        ) : (
          <ul className="space-y-5">
            {top.map((c) => (
              <li key={c.id} className="animate-fade-in space-y-3">
                {bubble(c, false)}
                {replies(c.id).length > 0 && (
                  <ul className="ml-5 space-y-3 border-l border-ink/40 pl-4">
                    {replies(c.id).map((r) => (
                      <li key={r.id}>{bubble(r, true)}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
