import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { GAME_COLUMNS, settleGames, type CorpseGame } from "@/lib/corpse/server";
import { CORPSE_LENGTH, CORPSE_MODES, formatLeft } from "@tunemate/core/corpse/shared";
import { ago } from "@tunemate/core/format";
import type { Author } from "@tunemate/core/community/shared";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { CommunityTabs } from "../CommunityTabs";

export const metadata = { title: "Exquisite Corpse" };

function GameCard({ game, line, accent, delay }: { game: CorpseGame; line: React.ReactNode; accent?: boolean; delay: number }) {
  const mode = CORPSE_MODES.find((m) => m.id === game.mode)!;
  return (
    <Link
      href={`/community/corpse/${game.id}`}
      className={`sheet glass-raised group block animate-fade-up p-4 transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[4px_4px_0_rgb(var(--rule))] ${accent ? "ring-2 ring-riso-red ring-offset-2 ring-offset-paper" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="headline line-clamp-2 text-[22px] leading-[1.05] group-hover:text-riso-red">{game.theme ? `“${game.theme}”` : "A blind chain"}</p>
        <span className="chip shrink-0 py-0.5 text-[10px]">{mode.label}</span>
      </div>
      <div className="mt-3 flex gap-1" aria-label={`${game.turns_taken} of ${CORPSE_LENGTH} songs`}>
        {Array.from({ length: CORPSE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-[1px] border border-ink ${i < game.turns_taken ? (game.status === "complete" ? "bg-riso-green" : "bg-riso-red") : "bg-paper-light"}`}
          />
        ))}
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">{line}</p>
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="kicker">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default async function CorpseHubPage() {
  const { supabase, user } = await requireUser();
  const { data: seats } = await supabase.from("corpse_players").select("game_id").eq("user_id", user.id);
  const myIds = (seats ?? []).map((s) => s.game_id);

  // Hand on turns that ran out of time first, with a lighter query (identical reads in one render are deduplicated).
  const [{ data: dueMine }, { data: dueOpen }] = await Promise.all([
    myIds.length ? supabase.from("corpse_games").select("id, status, turn_deadline").in("id", myIds).eq("status", "active") : { data: [] },
    supabase.from("corpse_games").select("id, status, turn_deadline").eq("mode", "open").eq("status", "active").limit(30),
  ]);
  await settleGames([...(dueMine ?? []), ...(dueOpen ?? [])]);

  const fetchGames = async () => {
    const [mine, open, revealed] = await Promise.all([
      myIds.length ? supabase.from("corpse_games").select(GAME_COLUMNS).in("id", myIds).order("created_at", { ascending: false }).limit(100).returns<CorpseGame[]>() : { data: [] },
      supabase.from("corpse_games").select(GAME_COLUMNS).eq("mode", "open").eq("status", "active").order("created_at", { ascending: false }).limit(30).returns<CorpseGame[]>(),
      supabase.from("corpse_games").select(GAME_COLUMNS).eq("mode", "open").eq("status", "complete").order("completed_at", { ascending: false }).limit(10).returns<CorpseGame[]>(),
    ]);
    return { mine: mine.data ?? [], open: open.data ?? [], revealed: revealed.data ?? [] };
  };
  const games = await fetchGames();

  // Leave out open games with someone you've blocked (or who blocked you).
  const { data: blocks } = await createAdminClient().from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
  const blockedIds = new Set((blocks ?? []).map((b) => (b.blocker_id === user.id ? b.blocked_id : b.blocker_id)));
  const openIds = games.open.map((g) => g.id).filter((id) => !myIds.includes(id));
  const { data: openSeats } = openIds.length ? await supabase.from("corpse_players").select("game_id, user_id").in("game_id", openIds) : { data: [] };
  const tainted = new Set((openSeats ?? []).filter((s) => blockedIds.has(s.user_id)).map((s) => s.game_id));

  const authors = await loadAuthors(user.id, [...games.mine, ...games.open].map((g) => g.current_user_id ?? ""));
  const who = (id: string | null): Author | null => (id ? authors.get(id) ?? unknownAuthor(id) : null);

  const yourTurn = games.mine.filter((g) => g.status === "active" && g.current_user_id === user.id);
  const waiting = games.mine.filter((g) => g.status === "active" && g.current_user_id !== user.id);
  const joinable = games.open.filter((g) => !myIds.includes(g.id) && !tainted.has(g.id));
  const done = [...games.mine.filter((g) => g.status === "complete"), ...games.revealed.filter((g) => !myIds.includes(g.id))];
  const ended = games.mine.filter((g) => g.status === "cancelled" || g.status === "stalled");
  const nothing = !yourTurn.length && !waiting.length && !joinable.length && !done.length && !ended.length;
  let d = 0;
  const delay = () => Math.min(d++, 8) * 40;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · Exquisite corpse"
        title={
          <>
            Pass the <span className="text-riso-red">tape</span>
          </>
        }
        standfirst="A playlist made blind. Each player sees only the previous song, adds one that connects, and passes it on. After ten songs, the whole chain is revealed."
        scribble="fold here ✂"
      >
        <Link href="/community/corpse/new" className="btn-primary mt-4">
          Start a chain →
        </Link>
      </PageHeader>
      <CommunityTabs />

      {nothing && (
        <EmptyState
          title="No chains yet"
          body="Start one with a match, a few friends or the whole community. You pick the opening song."
          href="/community/corpse/new"
          cta="Start a chain"
          scribble="side A: blank"
        />
      )}

      {yourTurn.length > 0 && (
        <Section title={`Your turn · ${yourTurn.length}`}>
          {yourTurn.map((g) => (
            <GameCard key={g.id} game={g} accent delay={delay()} line={<span className="font-bold text-riso-red">Your move · {formatLeft(g.turn_deadline)}</span>} />
          ))}
        </Section>
      )}
      {waiting.length > 0 && (
        <Section title="Waiting on others">
          {waiting.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              delay={delay()}
              line={g.current_user_id ? `${who(g.current_user_id)!.display_name} is up · ${formatLeft(g.turn_deadline)}` : "Next turn is open to anyone"}
            />
          ))}
        </Section>
      )}
      {joinable.length > 0 && (
        <Section title="Open chains · jump in">
          {joinable.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              delay={delay()}
              line={g.current_user_id ? `Someone's on it · ${formatLeft(g.turn_deadline)}` : `Next turn is free · song ${g.turns_taken + 1} of ${CORPSE_LENGTH}`}
            />
          ))}
        </Section>
      )}
      {done.length > 0 && (
        <Section title="Revealed">
          {done.map((g) => (
            <GameCard key={g.id} game={g} delay={delay()} line={`Revealed ${ago(g.completed_at ?? g.created_at)}`} />
          ))}
        </Section>
      )}
      {ended.length > 0 && (
        <Section title="Ended early">
          {ended.map((g) => (
            <GameCard key={g.id} game={g} delay={delay()} line={`${g.status === "cancelled" ? "Cancelled" : "Stalled"} at ${g.turns_taken} songs`} />
          ))}
        </Section>
      )}
    </div>
  );
}
