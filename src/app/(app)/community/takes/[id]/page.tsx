import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { timeAgo } from "@tunemate/core/format";
import { deleteHotTake, deleteTakeComment } from "@/app/actions/community";
import { Avatar } from "@/components/Art";
import { Byline } from "@/components/community/SongCard";
import { TakeVote } from "@/components/community/TakeCard";
import { ReportButton } from "@/components/community/ReportButton";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommentForm } from "@/components/community/CommentForm";
import { ReplyToggle } from "./ReplyToggle";

interface Comment {
  id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  hidden: boolean;
  created_at: string;
}

export default async function TakePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();
  const { data: take } = await supabase
    .from("hot_takes")
    .select("id, user_id, body, agree_count, disagree_count, comment_count, hidden, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!take) notFound();
  const [{ data: comments }, { data: vote }] = await Promise.all([
    supabase.from("hot_take_comments").select("id, user_id, parent_id, body, hidden, created_at").eq("take_id", id).order("created_at").limit(500).returns<Comment[]>(),
    supabase.from("hot_take_votes").select("agree").eq("take_id", id).eq("user_id", user.id).maybeSingle(),
  ]);
  const list = comments ?? [];
  const authors = await loadAuthors(user.id, [take.user_id, ...list.map((c) => c.user_id)]);
  const author = (uid: string) => authors.get(uid) ?? unknownAuthor(uid);
  const top = list.filter((c) => !c.parent_id);
  const replies = (pid: string) => list.filter((c) => c.parent_id === pid);
  const opId = take.user_id;

  const bubble = (c: Comment, isReply: boolean) => {
    const a = author(c.user_id);
    const isOp = c.user_id === opId;
    return (
      <div className="flex gap-2.5">
        <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className={isReply ? "h-7 w-7 text-[9px]" : "h-9 w-9 text-[11px]"} />
        <div className="min-w-0 flex-1">
          <div className={`inline-block max-w-full rounded-[14px] rounded-tl-[3px] border-[1.5px] border-ink px-3.5 py-2 ${isOp ? "bg-riso-yellow/50" : "bg-paper-light"}`}>
            <p className="text-[13px] font-semibold">
              {a.linkable ? (
                <Link href={`/u/${a.id}`} className="hover:text-riso-red">
                  {a.display_name}
                </Link>
              ) : (
                a.display_name
              )}
              {isOp && <span className="ml-1.5 rounded-full bg-ink px-1.5 py-px font-mono text-[9px] uppercase tracking-wider text-paper-light">OP</span>}
            </p>
            {c.hidden && <p className="font-mono text-[10px] uppercase text-riso-red">Hidden by a moderator</p>}
            <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{c.body}</p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 pl-1">
            <span className="font-mono text-[10px] text-ink-muted">{timeAgo(c.created_at)}</span>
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
    <div className="mx-auto max-w-3xl space-y-8 animate-fade-up">
      <Link href="/community/takes" className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
        ← All hot takes
      </Link>
      <article className="sheet p-6 shadow-[5px_5px_0_rgb(var(--rule))]">
        <div className="flex items-center justify-between gap-2">
          <Byline author={author(take.user_id)} when={timeAgo(take.created_at)} />
          {take.user_id === user.id ? (
            <ConfirmAction label="Delete" confirm="Delete this take?" action={deleteHotTake.bind(null, id)} redirectTo="/community/takes" />
          ) : (
            <ReportButton type="hot_take" targetId={id} />
          )}
        </div>
        {take.hidden && <p className="note-err mt-3">Hidden by a moderator. Only you can see it.</p>}
        <h1 className="relative mt-4 pl-8 font-serif text-[28px] font-medium leading-snug sm:text-[34px]">
          <span className="absolute left-0 top-0 font-display text-[48px] leading-none text-riso-red" aria-hidden>
            “
          </span>
          {take.body}
        </h1>
        <div className="mt-5">
          <TakeVote takeId={id} agree={take.agree_count} disagree={take.disagree_count} mine={vote ? vote.agree : null} commentCount={take.comment_count} showCommentsLink={false} />
        </div>
      </article>

      <section className="space-y-5">
        <h2 className="label">The argument · {list.length}</h2>
        <CommentForm kind="take" targetId={id} placeholder="Agree? Disagree? Say why…" />
        {top.length === 0 ? (
          <p className="text-center font-serif text-[17px] italic text-ink-muted">No one&apos;s weighed in yet. Start the debate.</p>
        ) : (
          <ul className="space-y-5">
            {top.map((c) => (
              <li key={c.id} className="animate-fade-in space-y-3">
                {bubble(c, false)}
                {replies(c.id).length > 0 && (
                  <ul className="ml-5 space-y-3 border-l-[1.5px] border-dashed border-ink/40 pl-4">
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
