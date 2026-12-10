import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { GAME_COLUMNS, TURN_COLUMNS, previousTurnFor, settleGames, turnFacts, type CorpseGame, type CorpseTurn } from "@/lib/corpse/server";
import { CORPSE_LENGTH, CORPSE_MODES, OPEN_MAX_PER_PERSON, connectionLabel, formatLeft, possibleConnections } from "@tunemate/core/corpse/shared";
import { cancelCorpse } from "@/app/actions/corpse";
import { isUuid } from "@tunemate/core/validate";
import { ago } from "@tunemate/core/format";
import { PageHeader } from "@/components/PageHeader";
import { CoverArt, Avatar } from "@/components/Art";
import { Byline, PlayLink, SongRow } from "@/components/community/SongCard";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../../CommunityTabs";
import { ClaimTurnButton, ShareCorpseButton, TurnForm } from "./CorpseClient";
import { ArtMosaic } from "@/components/ArtMosaic";
import { ArtGlow } from "@/components/ArtGlow";

export const metadata = { title: "Exquisite Corpse" };

function Progress({ taken, status }: { taken: number; status: CorpseGame["status"] }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${taken} of ${CORPSE_LENGTH} songs added`}>
      {Array.from({ length: CORPSE_LENGTH }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-[2px] border-[1.5px] border-ink transition-colors duration-500 ${
            i < taken ? (status === "complete" ? "bg-riso-green" : "bg-riso-red") : i === taken && status === "active" ? "animate-pulse bg-riso-yellow" : "bg-paper-light"
          }`}
        />
      ))}
      <span className="ml-2 shrink-0 font-mono text-[11px] font-bold">
        {taken}/{CORPSE_LENGTH}
      </span>
    </div>
  );
}

export default async function CorpseGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();

  // Hand on a turn that ran out of time before reading the game. (Two identical reads in one
  // render would be deduplicated by Next, so the cheap check uses its own query.)
  const { data: due } = await supabase.from("corpse_games").select("id, status, turn_deadline").eq("id", id).maybeSingle();
  if (!due) notFound();
  await settleGames([due]);
  const { data: game } = await supabase.from("corpse_games").select(GAME_COLUMNS).eq("id", id).maybeSingle<CorpseGame>();
  if (!game) notFound();

  const [{ data: players }, { data: turns }] = await Promise.all([
    supabase.from("corpse_players").select("user_id, seat").eq("game_id", id).order("seat"),
    // RLS: your own turns until the reveal, then all of them.
    supabase.from("corpse_turns").select(TURN_COLUMNS).eq("game_id", id).order("position").returns<CorpseTurn[]>(),
  ]);
  const seats = players ?? [];
  const isPlayer = seats.some((p) => p.user_id === user.id);
  const authors = await loadAuthors(user.id, [game.creator_id, ...seats.map((p) => p.user_id), ...(turns ?? []).map((t) => t.user_id ?? "")]);
  const who = (uid: string | null) => (uid ? authors.get(uid) ?? unknownAuthor(uid) : unknownAuthor("gone"));
  const mode = CORPSE_MODES.find((m) => m.id === game.mode)!;
  const myTurn = game.status === "active" && game.current_user_id === user.id;
  const prev = myTurn ? await previousTurnFor(user.id, game) : null;
  const mine = (turns ?? []).filter((t) => t.user_id === user.id);
  const contributors = new Set((turns ?? []).map((t) => t.user_id).filter(Boolean)).size;

  const header = (
    <PageHeader
      kicker={`Exquisite corpse · ${mode.label}`}
      title={game.theme ? <>&ldquo;{game.theme}&rdquo;</> : <>A blind chain</>}
      standfirst={
        game.status === "complete"
          ? `Revealed: ${CORPSE_LENGTH} songs from ${contributors} ${contributors === 1 ? "person" : "people"}, each picked after seeing just one.`
          : "Each player sees only the song before theirs. The whole chain is revealed at the end."
      }
      scribble={game.status === "complete" ? "unfolded!" : "no peeking"}
    >
      <Link href="/community/corpse" className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
        ← All games
      </Link>
    </PageHeader>
  );

  // ---------------------------------------------------------------- The reveal
  if (game.status === "complete") {
    const list = turns ?? [];
    return (
      <div className="space-y-10">
        {header}
        <CommunityTabs />
        <Progress taken={game.turns_taken} status={game.status} />
        {/* The reveal: the finished sleeve, then the chain unfolding as a timeline */}
        <section className="relative grid items-center gap-8 overflow-hidden rounded-card border-[1.5px] border-ink p-5 sm:p-8 md:grid-cols-[auto_1fr]">
          <ArtGlow url={list.find((t) => t.art_url)?.art_url} x="20%" y="50%" />
          <div className="relative mx-auto w-56 sm:w-64">
            <ArtMosaic items={list.map((t) => ({ url: t.art_url, seed: t.title + t.artist }))} className="rounded-art shadow-art" />
            <span className="absolute -right-4 -top-4 animate-stamp rounded-full border-2 border-riso-green bg-paper px-3 py-1.5 font-display text-lg uppercase text-riso-green shadow-lift">
              Unfolded
            </span>
          </div>
          <div className="relative min-w-0">
            <p className="kicker">The full chain</p>
            <p className="headline mt-2 text-[40px] leading-[0.9] sm:text-[56px]">
              {list.length} songs,
              <br />
              {contributors} {contributors === 1 ? "mind" : "minds"}
            </p>
            <p className="mt-3 max-w-md font-serif text-lg italic text-ink-soft">Nobody saw more than the song before theirs. This is what you made together.</p>
            <ul className="mt-5 flex flex-wrap gap-3" aria-label="Contributors">
              {[...new Set(list.map((t) => t.user_id))].map((uid, i) => {
                const a = who(uid);
                const n = list.filter((t) => t.user_id === uid).length;
                return (
                  <li key={uid ?? i} className="flex animate-fade-up items-center gap-2 rounded-full border border-ink py-1 pl-1 pr-3 dark:bg-white/[0.04]" style={{ animationDelay: `${300 + i * 60}ms` }}>
                    <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className="h-7 w-7 text-[10px]" />
                    <span className="text-[13px] font-semibold">{a.display_name}</span>
                    <span className="font-mono text-[10px] text-ink-muted">×{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <ol className="relative ml-4 border-l-[1.5px] border-dashed border-ink pl-8 sm:ml-6 sm:pl-10" aria-label="The chain, in order">
          {list.map((t, i) => {
            const a = who(t.user_id);
            return (
              <li key={t.position} className="relative animate-reveal pb-8 last:pb-0" style={{ animationDelay: `${150 + i * 90}ms` }}>
                {/* Node: the contributor, pinned to the line */}
                <span className="absolute -left-[calc(2rem+15px)] top-0 sm:-left-[calc(2.5rem+15px)]">
                  <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className="h-[30px] w-[30px] text-[10px] ring-4 ring-paper" />
                </span>
                {i > 0 && (
                  <p className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-serif text-[15px] italic leading-snug text-ink-soft">
                    <span className="shrink-0 rounded-full border border-ink bg-riso-yellow px-2 py-0.5 font-mono text-[9px] font-bold uppercase not-italic tracking-wider text-vinyl">
                      linked by {connectionLabel(t.connection).toLowerCase()}
                    </span>
                    &ldquo;{t.explanation}&rdquo;
                  </p>
                )}
                <div className="sheet glass-raised flex items-center gap-4 p-3 sm:p-4">
                  <span className="hidden w-7 shrink-0 text-center font-display text-2xl text-ink-muted sm:block">{String(i + 1).padStart(2, "0")}</span>
                  <CoverArt url={t.art_url} seed={t.title + t.artist} className="h-16 w-16 shrink-0 rounded-art shadow-lift sm:h-20 sm:w-20" />
                  <div className="min-w-0 flex-1">
                    <p className="headline line-clamp-2 text-[22px] leading-[1.02] sm:text-[26px]">{t.title}</p>
                    <p className="truncate font-serif italic text-ink-soft">by {t.artist}</p>
                    <div className="mt-1.5">
                      <Byline author={a} />
                    </div>
                  </div>
                  <PlayLink song={t} />
                </div>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <ShareCorpseButton gameId={game.id} theme={game.theme} />
          {game.mode !== "open" && isPlayer && (
            <Link href="/community/corpse/new" className="btn-ghost btn-sm">
              Start another →
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- In play / ended early
  const current = game.current_user_id ? who(game.current_user_id) : null;
  const myCount = mine.length;
  const lastWasMe = (turns ?? []).some((t) => t.position === game.turns_taken - 1 && t.user_id === user.id);
  const canClaim = game.mode === "open" && game.status === "active" && !game.current_user_id && !lastWasMe && myCount < OPEN_MAX_PER_PERSON;

  return (
    <div className="space-y-8 animate-fade-up">
      {header}
      <CommunityTabs />
      <div className="space-y-3">
        <Progress taken={game.turns_taken} status={game.status} />
        {game.status === "active" && (
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {myTurn ? (
              <span className="text-riso-red">Your turn · {formatLeft(game.turn_deadline)}</span>
            ) : current ? (
              <>
                Waiting on {current.display_name} · {formatLeft(game.turn_deadline)}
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
          <p className="font-serif text-sm italic text-ink-muted">
            {game.last_missed_by === user.id ? "Your last turn ran out of time, so it moved on." : `${who(game.last_missed_by).display_name} ran out of time, so the turn moved on.`}
          </p>
        )}
      </div>

      {myTurn && prev && (
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="sheet relative overflow-hidden p-5">
            <p className="kicker">The song before yours · #{prev.position + 1}</p>
            <div className="mt-4 flex gap-4">
              <CoverArt url={prev.art_url} seed={prev.title + prev.artist} className="h-28 w-28 shrink-0 rounded-[2px] border-[1.5px] border-ink" />
              <div className="min-w-0">
                <p className="headline line-clamp-2 text-2xl leading-[1.05]">{prev.title}</p>
                <p className="mt-1 truncate font-serif italic text-ink-soft">by {prev.artist}</p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  {[prev.genres.slice(0, 2).join(", "), prev.release_year].filter(Boolean).join(" · ") || "No genre or year on file"}
                </p>
                <div className="mt-3">
                  <PlayLink song={prev} />
                </div>
              </div>
            </div>
            <p className="mt-5 border-t-[1.5px] border-dashed border-rule pt-3 font-serif text-sm italic text-ink-muted">
              That&apos;s all you get to see. Everything before it stays folded until the reveal.
            </p>
          </div>
          <TurnForm
            gameId={game.id}
            position={game.turns_taken}
            prevTitle={prev.title}
            possible={possibleConnections(turnFacts(prev))}
            last={game.turns_taken === CORPSE_LENGTH - 1}
          />
        </section>
      )}

      {canClaim && (
        <section className="sheet flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="headline text-2xl">Take the next turn?</p>
            <p className="font-serif italic text-ink-soft">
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
          <p className="label">{game.mode === "open" ? "Players so far" : "Turn order"}</p>
          <ol className="mt-2 space-y-2">
            {seats.map((p) => {
              const a = who(p.user_id);
              const now = p.user_id === game.current_user_id && game.status === "active";
              return (
                <li key={p.user_id} className={`flex items-center gap-3 rounded-[3px] px-2 py-1.5 ${now ? "bg-riso-yellow/40" : ""}`}>
                  <span className="w-5 font-mono text-[11px] font-bold text-riso-red">{p.seat + 1}</span>
                  <Avatar url={a.avatar_url} name={a.display_name} seed={a.id} className="h-8 w-8 text-[10px]" />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {a.display_name}
                    {p.user_id === user.id ? " (you)" : ""}
                  </span>
                  {now && <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-riso-red">Now</span>}
                  {p.user_id === game.creator_id && <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Started it</span>}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-ink-faint">Started {ago(game.created_at)}</p>
        </section>

        <section className="sheet p-5">
          <p className="label">Your songs in this chain · kept secret</p>
          {mine.length ? (
            <ol className="mt-2 space-y-3">
              {mine.map((t) => (
                <li key={t.position}>
                  <SongRow song={t} index={t.position} size="sm">
                    {t.connection && <p className="mt-0.5 truncate font-serif text-[13px] italic text-ink-muted">{connectionLabel(t.connection)}: {t.explanation}</p>}
                  </SongRow>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 font-serif italic text-ink-muted">{isPlayer ? "You haven't added a song yet." : "Join in to add yours."}</p>
          )}
        </section>
      </div>

      {game.creator_id === user.id && game.status === "active" && (
        <div className="text-right">
          <ConfirmAction label="Cancel this game" confirm="Cancel for everyone? It won't be revealed." action={cancelCorpse.bind(null, game.id)} />
        </div>
      )}
    </div>
  );
}
