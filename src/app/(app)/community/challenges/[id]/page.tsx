import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { getChallenge } from "@/server/services/feeds";
import { authorOf, type Submission } from "@tunemate/core/api/community";
import { countBy } from "@tunemate/core/community/shared";
import { timeAgo } from "@tunemate/core/format";
import { deleteSubmissionComment, withdrawSubmission } from "@/app/actions/community";
import { EmptyState } from "@/components/EmptyState";
import { SongRow, Byline } from "@/components/community/SongCard";
import { ReactionBar } from "@/components/community/ReactionBar";
import { ReportButton } from "@/components/community/ReportButton";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommentForm } from "@/components/community/CommentForm";
import { ChallengeEntryForm } from "./ChallengeEntryForm";

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireUser();
  const { user } = ctx;
  const detail = await getChallenge(ctx, id);
  if (!detail) notFound();
  const { challenge: c, open, mine, others, stats, authors } = detail;
  const author = (uid: string) => authorOf(authors, uid);

  const renderSubmission = (s: Submission, i: number) => (
    <li key={s.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
      <article className={`sheet overflow-hidden ${s.user_id === user.id ? "border-riso-red shadow-[4px_4px_0_rgb(var(--riso-red))]" : ""}`}>
        <header className="flex items-center justify-between gap-2 border-b-[1.5px] border-ink px-4 py-2.5">
          <Byline author={author(s.user_id)} when={timeAgo(s.created_at)} />
          {s.user_id === user.id ? (
            open && <ConfirmAction label="Withdraw" confirm="Withdraw your entry?" action={withdrawSubmission.bind(null, s.id, id)} />
          ) : (
            <ReportButton type="challenge_submission" targetId={s.id} />
          )}
        </header>
        <ol className="space-y-3 p-4">
          {s.challenge_tracks
            .map((t) => (
              <li key={t.position}>
                <SongRow song={t} index={t.position} size="sm">
                  {t.note && <p className="mt-0.5 font-serif text-[14px] italic leading-snug text-ink-soft">{t.note}</p>}
                </SongRow>
              </li>
            ))}
        </ol>
        <div className="border-t-[1.5px] border-dashed border-ink/30 px-4 py-2.5">
          <ReactionBar kind="submission" targetId={s.id} counts={countBy(s.submission_reactions)} mine={s.submission_reactions.find((r) => r.user_id === user.id)?.emoji ?? null} />
        </div>
        <div className="space-y-2 border-t-[1.5px] border-ink bg-paper px-4 py-3">
          {s.submission_comments
            .map((cm) => (
              <div key={cm.id} className="text-[14px] leading-snug">
                <span className="font-semibold">{author(cm.user_id).display_name}</span> <span className="whitespace-pre-wrap break-words">{cm.body}</span>
                <span className="ml-2 font-mono text-[10px] text-ink-muted">{timeAgo(cm.created_at)}</span>
                {cm.user_id === user.id ? (
                  <span className="ml-2">
                    <ConfirmAction label="delete" confirm="Delete?" action={deleteSubmissionComment.bind(null, cm.id, id)} />
                  </span>
                ) : (
                  <span className="ml-2">
                    <ReportButton type="submission_comment" targetId={cm.id} />
                  </span>
                )}
              </div>
            ))}
          <CommentForm kind="submission" targetId={s.id} parentPath={id} placeholder="Say something about these five…" />
        </div>
      </article>
    </li>
  );

  return (
    <div className="space-y-8 animate-fade-up">
      <Link href="/community/challenges" className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
        ← All challenges
      </Link>
      <header className="relative overflow-hidden rounded-[6px] border-[1.5px] border-ink bg-riso-yellow p-6 shadow-[5px_5px_0_rgb(var(--rule))]">
        <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden />
        <p className="kicker relative">{open ? "Open now" : "Closed"} · 5-song challenge</p>
        <h1 className="headline relative mt-2 text-[44px] leading-[0.95] sm:text-[58px]">{c.title}</h1>
        {c.description && <p className="relative mt-2 max-w-xl font-serif text-lg italic leading-snug">{c.description}</p>}
        <p className="relative mt-3 font-mono text-[11px] uppercase tracking-[0.14em]">
          {new Date(c.starts_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {new Date(c.ends_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
        </p>
      </header>

      <section aria-label="Participation" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat n={String(stats.entries)} label={stats.entries === 1 ? "Entry" : "Entries"} />
        <Stat n={String(stats.reactions)} label="Reactions" />
        <Stat n={stats.topArtist ? stats.topArtist.name : "—"} label={stats.topArtist ? `Most picked artist · ${stats.topArtist.lists} lists` : "Most picked artist"} small />
        <Stat n={stats.topSong ? stats.topSong.title : "—"} label={stats.topSong ? `Most picked song · ${stats.topSong.times}×` : "Most picked song"} small />
      </section>

      {open && !mine && <ChallengeEntryForm challengeId={id} />}

      {mine && (
        <section>
          <h2 className="label">Your five</h2>
          <ul>{renderSubmission(mine, 0)}</ul>
        </section>
      )}

      <section>
        <h2 className="label">{mine ? "Everyone else" : "Entries"} · {others.length}</h2>
        {others.length ? (
          <ul className="grid gap-5 lg:grid-cols-2">{others.map(renderSubmission)}</ul>
        ) : (
          <EmptyState title={open ? "No one else yet" : "No other entries"} body={open ? "Entries from other listeners show up here as they come in." : "This round has closed."} scribble="waiting room" />
        )}
      </section>
    </div>
  );
}

function Stat({ n, label, small = false }: { n: string; label: string; small?: boolean }) {
  return (
    <div className="sheet p-3">
      <p className={`headline truncate leading-none ${small ? "text-[22px]" : "text-[36px]"}`} title={n}>
        {n}
      </p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{label}</p>
    </div>
  );
}
