import Link from "next/link";
import { Folds } from "../Folds";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getCorpseGame } from "@/server/services/corpse-reads";
import { authorOf, type CorpseGame } from "@tunemate/core/api/community";
import { CORPSE_LENGTH, OPEN_MAX_PER_PERSON, connectionLabel, formatLeft } from "@tunemate/core/corpse/shared";
import { cancelCorpse } from "@/app/actions/corpse";
import { isUuid } from "@tunemate/core/validate";
import { ago } from "@tunemate/core/format";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { Avatar } from "@/components/Art";
import { Weave } from "@/components/Weave";
import { Frame } from "@/components/Frame";
import { Byline, PlayLink, SongRow } from "@/components/community/SongCard";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../../CommunityTabs";
import { ClaimTurnButton, ShareCorpseButton, TurnForm } from "./CorpseClient";

export const metadata = { title: "Exquisite Corpse" };

function Progress({ taken, status }: { taken: number; status: CorpseGame["status"] }) {
  return (
    <div className="flex items-center gap-5">
      <span className="min-w-0 flex-1">
        <Folds taken={taken} total={CORPSE_LENGTH} next={status === "active"} />
      </span>
      <span className="shrink-0 text-[17px] font-bold tabular-nums">
        {taken} of {CORPSE_LENGTH}
      </span>
    </div>
  );
}

export default async function CorpseGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireUser();
  const { user } = ctx;
  const detail = await getCorpseGame(ctx, id);
  if (!detail) notFound();
  const { game, seats, turns, isPlayer, myTurn, prev, possible, canClaim, lastWasMe, contributors } = detail;
  const who = (uid: string | null) => authorOf(detail.authors, uid ?? "gone");
  const mine = turns.filter((t) => t.user_id === user.id);

  const header = (
    <DiscoverHeader page="corpse"
      lines={[game.theme ?? "A blind chain"]}
      standfirst={
        game.status === "complete"
          ? `Revealed: ${CORPSE_LENGTH} songs from ${contributors} ${contributors === 1 ? "person" : "people"}, each picked after seeing just one.`
          : "Each player sees only the song before theirs. The whole chain is revealed at the end."
      }
    >
      <Link href="/community/corpse" className="link py-2">
        All games
      </Link>
    </DiscoverHeader>
  );

  // ---------------------------------------------------------------- The reveal
  if (game.status === "complete") {
    const list = turns;
    return (
      <div className="space-y-10">
        {header}
        <CommunityTabs />
        <Progress taken={game.turns_taken} status={game.status} />
        <section className="grid items-end gap-x-10 gap-y-6 md:grid-cols-12">
          <div className="min-w-0 md:col-span-6">
            <h2 className="display text-[41px] sm:text-[53px]">
              The whole chain
            </h2>
            <p className="mt-3 max-w-[40ch] text-[17px] leading-snug text-ink-soft">Nobody saw more than the song before theirs. This is what you made together.</p>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 md:col-span-6 md:justify-end" aria-label="Contributors">
            {[...new Set(list.map((t) => t.user_id))].map((uid, i) => {
              const a = who(uid);
              const n = list.filter((t) => t.user_id === uid).length;
              return (
                <li key={uid ?? i} className="flex items-center gap-2.5 text-[17px]">
                  <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className="h-9 w-9 text-[16px]" />
                  <span className="font-bold">{a.display_name}</span>
                  <span className="text-ink-muted">
                    {n} song{n === 1 ? "" : "s"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* The chain: covers threaded together, with the link between two songs written where they join. */}
        <ol aria-label="The chain, in order" data-queue className="max-w-[860px]">
          {list.map((t, i) => (
            <li key={t.position} className="animate-fade-up" style={{ animationDelay: `${150 + i * 90}ms` }}>
              {i > 0 && (
                <p className="relative py-4 pl-[136px] text-[16px] leading-snug text-ink-soft before:absolute before:bottom-0 before:left-[55px] before:top-0 before:w-[3px] before:bg-accent sm:pl-[208px] sm:before:left-[87px]">
                  <span className="font-bold text-ink">{connectionLabel(t.connection)}.</span> {t.explanation}
                </p>
              )}
              <div className="group flex items-center gap-6 sm:gap-8">
                <Frame url={t.art_url} seed={t.title + t.artist} label={t.title} play={{ title: t.title, artist: t.artist, url: t.url }} className="w-28 shrink-0 sm:w-44" />
                <div className="min-w-0 flex-1">
                  <h3 className="display line-clamp-3 break-words text-[35px] sm:text-[50px]">{t.title}</h3>
                  <p className="mt-1 truncate text-[17px] text-ink-soft">{t.artist}</p>
                  <Byline author={who(t.user_id)} className="mt-3" />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <ShareCorpseButton gameId={game.id} theme={game.theme} />
          {game.mode !== "open" && isPlayer && (
            <Link href="/community/corpse/new" className="btn-ghost btn-sm">
              Start another
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- In play / ended early
  const current = game.current_user_id ? who(game.current_user_id) : null;

  return (
    <div className="space-y-8 animate-fade-up">
      {header}
      <CommunityTabs />
      <div className="space-y-3">
        <Progress taken={game.turns_taken} status={game.status} />
        {game.status === "active" && (
          <p className="text-[15px] text-ink-muted">
            {myTurn ? (
              <span className="text-accent">Your turn, {formatLeft(game.turn_deadline)}</span>
            ) : current ? (
              <>
                Waiting on {current.display_name}, {formatLeft(game.turn_deadline)}
              </>
            ) : (
              <>Next turn is open to anyone</>
            )}
          </p>
        )}
        {game.status === "cancelled" && (
          <p className="note-info">
            {game.creator_id === user.id ? "You called this chain off" : "The person who started this chain called it off"} after {game.turns_taken} songs. Your picks stay below.
          </p>
        )}
        {game.status === "stalled" && (
          <p className="note-info">This chain stalled: too many turns ran out of time in a row. It stopped at {game.turns_taken} songs. Your picks stay below.</p>
        )}
        {game.status === "active" && game.last_missed_by && game.missed_in_row > 0 && (
          <p className="text-[15px] text-ink-muted">
            {game.last_missed_by === user.id ? "Your last turn ran out of time, so it moved on." : `${who(game.last_missed_by).display_name} ran out of time, so the turn moved on.`}
          </p>
        )}
      </div>

      {myTurn && prev && possible && (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="stock pair-2 self-start overflow-hidden p-5 pt-[60px]">
            <span className="absolute inset-x-0 top-0 block h-10">
              <Weave seed={game.id} cols={36} rows={3} />
            </span>
            <p className="text-[17px] font-semibold">The song before yours</p>
            <div className="mt-3 space-y-4">
              <Frame url={prev.art_url} seed={prev.title + prev.artist} label={prev.title} className="w-full" />
              <div className="min-w-0">
                <p className="display line-clamp-3 text-[38px]">{prev.title}</p>
                <p className="mt-1 truncate text-ink-soft">by {prev.artist}</p>
                <p className="mt-2 text-[15px] text-ink-muted">
                  {[prev.genres.slice(0, 2).join(", "), prev.release_year].filter(Boolean).join(", ") || "No genre or year on file"}
                </p>
                <div className="mt-3">
                  <PlayLink song={prev} />
                </div>
              </div>
            </div>
            <p className="mt-5 border-t border-ink pt-3 text-[15px] text-ink-muted">
              That&apos;s all you get to see. Everything before it stays hidden until the reveal.
            </p>
          </div>
          <TurnForm
            gameId={game.id}
            position={game.turns_taken}
            prevTitle={prev.title}
            possible={possible}
            last={game.turns_taken === CORPSE_LENGTH - 1}
          />
        </section>
      )}

      {canClaim && (
        <section className="sheet flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="headline text-[21px]">Take the next turn?</p>
            <p className="text-ink-soft">
              You&apos;ll see one song and have {game.turn_hours < 24 ? `${game.turn_hours} hours` : `${game.turn_hours / 24} day${game.turn_hours === 24 ? "" : "s"}`} to add yours. Up to {OPEN_MAX_PER_PERSON} songs each.
            </p>
          </div>
          <ClaimTurnButton gameId={game.id} />
        </section>
      )}
      {game.mode === "open" && game.status === "active" && !game.current_user_id && !canClaim && (
        <p className="note-info">{lastWasMe ? "You added the last song. Someone else goes next." : `You've added ${OPEN_MAX_PER_PERSON} songs already. Wait for the reveal!`}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="sheet p-5">
          <p className="headline text-[21px]">{game.mode === "open" ? "Players so far" : "Turn order"}</p>
          <ol className="mt-2 space-y-2">
            {seats.map((p) => {
              const a = who(p.user_id);
              const now = p.user_id === game.current_user_id && game.status === "active";
              return (
                <li key={p.user_id} className={`flex items-center gap-3 rounded-control px-2 py-1.5 ${now ? "bg-ink/10" : ""}`}>
                  <span className="w-5 text-[15px] tabular-nums text-ink-muted">{p.seat + 1}</span>
                  <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className="h-8 w-8 text-[15px]" />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {a.display_name}
                    {p.user_id === user.id ? " (you)" : ""}
                  </span>
                  {now && <span className="text-[15px] font-bold text-accent">Now</span>}
                  {p.user_id === game.creator_id && <span className="text-[15px] text-ink-muted">Started it</span>}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-[15px] text-ink-muted">Started {ago(game.created_at)}</p>
        </section>

        <section className="sheet p-5">
          <p className="headline text-[21px]">Your songs, kept secret for now</p>
          {mine.length ? (
            <ol className="mt-2 space-y-3">
              {mine.map((t) => (
                <li key={t.position}>
                  <SongRow song={t} index={t.position} size="sm">
                    {t.connection && <p className="mt-0.5 truncate text-[15px] text-ink-muted">{connectionLabel(t.connection)}: {t.explanation}</p>}
                  </SongRow>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-ink-muted">{isPlayer ? "You haven't added a song yet." : "Join in to add yours."}</p>
          )}
        </section>
      </div>

      {game.creator_id === user.id && game.status === "active" && (
        <div>
          <ConfirmAction label="Cancel this game" confirm="Cancel for everyone? It won't be revealed." action={cancelCorpse.bind(null, game.id)} />
        </div>
      )}
    </div>
  );
}
