import Link from "next/link";
import { SKY } from "@tunemate/core/tokens/stage";
import { glowVars } from "@/lib/inks";
import { Light } from "@/components/Light";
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
  const lit = [...(mine ? [mine] : []), ...others].flatMap((s) => s.challenge_tracks.map((t) => t.art_url)).filter((u): u is string => !!u);

  const renderSubmission = (s: Submission, i: number) => (
    <li key={s.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
      <article className={"sheet overflow-hidden"}>
        <header className="flex items-center justify-between gap-2 border-b border-ink px-4 py-2.5">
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
                  {t.note && <p className="mt-0.5 text-[15px] leading-snug text-ink-soft">{t.note}</p>}
                </SongRow>
              </li>
            ))}
        </ol>
        <div className="border-t border-ink px-4 py-2.5">
          <ReactionBar kind="submission" targetId={s.id} counts={countBy(s.submission_reactions)} mine={s.submission_reactions.find((r) => r.user_id === user.id)?.emoji ?? null} />
        </div>
        <div className="space-y-2 border-t border-ink px-4 py-3">
          {s.submission_comments
            .map((cm) => (
              <div key={cm.id} className="text-[15px] leading-snug">
                <span className="font-semibold">{author(cm.user_id).display_name}</span> <span className="whitespace-pre-wrap break-words">{cm.body}</span>
                <span className="ml-2 text-[15px] text-ink-muted">{timeAgo(cm.created_at)}</span>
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
    <div className="space-y-12">
      <header className="stock bleed top pb-10" style={glowVars(SKY)}>
        <Light left={lit[0]} right={lit[1]} />
        <div className="flex flex-wrap items-center justify-between gap-x-6 text-[16px] text-ink-soft">
          <Link href="/community/challenges" className="link">
            All challenges
          </Link>
          <span>
            {open ? "Open now" : "Closed"}, {new Date(c.starts_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} to {new Date(c.ends_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        </div>
        <h1 className="display mt-5 break-words text-[38px] sm:text-[60px]">
          {c.title}
        </h1>
        {c.description && <p className="mt-3 max-w-[52ch] text-[17px] leading-snug text-ink-soft sm:text-[19px]">{c.description}</p>}
      </header>

      <section aria-label="Participation" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat n={String(stats.entries)} label={stats.entries === 1 ? "Entry" : "Entries"} />
        <Stat n={String(stats.reactions)} label="Reactions" />
        <Stat n={stats.topArtist ? stats.topArtist.name : "None yet"} label={stats.topArtist ? `Most picked artist, on ${stats.topArtist.lists} lists` : "Most picked artist"} small />
        <Stat n={stats.topSong ? stats.topSong.title : "None yet"} label={stats.topSong ? `Most picked song, ${stats.topSong.times} times` : "Most picked song"} small />
      </section>

      {open && !mine && <ChallengeEntryForm challengeId={id} />}

      {mine && (
        <section>
          <h2 className="display mb-4 text-[26px] sm:text-[32px]">Your five</h2>
          <ul>{renderSubmission(mine, 0)}</ul>
        </section>
      )}

      <section>
        <h2 className="display mb-4 text-[26px] sm:text-[32px]">{mine ? "Everyone else" : "Entries"}</h2>
        {others.length ? (
          <ul className="grid items-start gap-x-8 gap-y-12 lg:grid-cols-2">{others.map(renderSubmission)}</ul>
        ) : (
          <EmptyState title={open ? "No one else yet" : "No other entries"} body={open ? "Entries from other listeners show up here as they come in." : "This round has closed."} />
        )}
      </section>
    </div>
  );
}

function Stat({ n, label, small = false }: { n: string; label: string; small?: boolean }) {
  return (
    <div>
      <p className={`headline truncate pb-1 ${small ? "text-[21px]" : "text-[21px]"}`} title={n}>
        {n}
      </p>
      <p className="mt-1 text-[15px] text-ink-muted">{label}</p>
    </div>
  );
}
