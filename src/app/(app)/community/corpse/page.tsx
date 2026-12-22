import Link from "next/link";
import { Folds } from "./Folds";
import { requireUser } from "@/lib/supabase/server";
import { getCorpseGames } from "@/server/services/corpse-reads";
import { authorOf, type CorpseGame } from "@tunemate/core/api/community";
import { CORPSE_LENGTH, CORPSE_MODES, formatLeft } from "@tunemate/core/corpse/shared";
import { ago } from "@tunemate/core/format";
import type { Author } from "@tunemate/core/community/shared";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { CommunityTabs } from "../CommunityTabs";

export const metadata = { title: "Exquisite Corpse" };

function GameCard({ game, line, accent, delay }: { game: CorpseGame; line: React.ReactNode; accent?: boolean; delay: number }) {
  const mode = CORPSE_MODES.find((m) => m.id === game.mode)!;
  return (
    <Link href={`/community/corpse/${game.id}`} className={`sheet group flex min-h-[190px] animate-fade-up flex-col p-5 transition-colors duration-200 hover:bg-paper-dark ${accent ? "ring-2 ring-accent" : ""}`} style={{ animationDelay: `${delay}ms` }}>
      <span className="text-[15px] text-ink-muted">{mode.label}</span>
      <span className="display mt-1 line-clamp-3 break-words text-[35px] sm:text-[41px]">{game.theme ?? "A blind chain"}</span>
      <span className="mt-auto flex items-center gap-4 pt-6">
        <Folds taken={game.turns_taken} />
        <span className="shrink-0 text-[15px] tabular-nums text-ink-muted">
          {game.turns_taken} of {CORPSE_LENGTH}
        </span>
      </span>
      <span className="pt-2 text-[16px]">{line}</span>
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="display text-[38px] sm:text-[47px]">{title}</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

export default async function CorpseHubPage() {
  const { yourTurn, waiting, joinable, revealed: done, ended, authors } = await getCorpseGames(await requireUser());
  const who = (id: string | null): Author | null => (id ? authorOf(authors, id) : null);
  const nothing = !yourTurn.length && !waiting.length && !joinable.length && !done.length && !ended.length;
  let d = 0;
  const delay = () => Math.min(d++, 8) * 40;

  return (
    <div className="space-y-12">
      <DiscoverHeader page="corpse"
        lines={["Exquisite","corpse"]}
        standfirst="A playlist made blind. Each player sees only the previous song, adds one that connects, and passes it on. After ten songs, the whole chain is revealed."
      >
        <Link href="/community/corpse/new" className="btn-primary">
          Start a chain
        </Link>
      </DiscoverHeader>
      <CommunityTabs />

      {nothing && (
        <EmptyState
          title="No chains yet"
          body="Start one with a match, a few friends or the whole community. You pick the opening song."
          href="/community/corpse/new"
          cta="Start a chain"
        />
      )}

      {yourTurn.length > 0 && (
        <Section title={"Your turn"}>
          {yourTurn.map((g) => (
            <GameCard key={g.id} game={g} accent delay={delay()} line={<span className="font-bold text-accent">Your move, {formatLeft(g.turn_deadline)}</span>} />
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
              line={g.current_user_id ? `${who(g.current_user_id)!.display_name} is up, ${formatLeft(g.turn_deadline)}` : "Next turn is open to anyone"}
            />
          ))}
        </Section>
      )}
      {joinable.length > 0 && (
        <Section title="Jump in">
          {joinable.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              delay={delay()}
              line={g.current_user_id ? `Someone's on it, ${formatLeft(g.turn_deadline)}` : `Next turn is free: song ${g.turns_taken + 1} of ${CORPSE_LENGTH}`}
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
