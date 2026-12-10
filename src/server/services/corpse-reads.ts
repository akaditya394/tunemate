/** Exquisite Corpse reads, shared by the website and /api/v1. Writes live in ./corpse. */
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAuthors } from "@/lib/community/server";
import { GAME_COLUMNS, TURN_COLUMNS, previousTurnFor, settleGames, turnFacts } from "@/lib/corpse/server";
import { OPEN_MAX_PER_PERSON, possibleConnections } from "@tunemate/core/corpse/shared";
import { isUuid } from "@tunemate/core/validate";
import { toAuthors, type CorpseGame, type CorpseGameDetail, type CorpseGames, type CorpseTurn } from "@tunemate/core/api/community";
import type { Ctx } from "../context";

export async function getCorpseGames({ supabase, user }: Ctx): Promise<CorpseGames> {
  const { data: seats } = await supabase.from("corpse_players").select("game_id").eq("user_id", user.id);
  const myIds = (seats ?? []).map((s) => s.game_id as string);

  // Hand on turns that ran out of time first.
  const [{ data: dueMine }, { data: dueOpen }] = await Promise.all([
    myIds.length ? supabase.from("corpse_games").select("id, status, turn_deadline").in("id", myIds).eq("status", "active") : { data: [] },
    supabase.from("corpse_games").select("id, status, turn_deadline").eq("mode", "open").eq("status", "active").limit(30),
  ]);
  await settleGames([...(dueMine ?? []), ...(dueOpen ?? [])]);

  const [mineRes, openRes, revealedRes] = await Promise.all([
    myIds.length
      ? supabase.from("corpse_games").select(GAME_COLUMNS).in("id", myIds).order("created_at", { ascending: false }).limit(100).returns<CorpseGame[]>()
      : { data: [] as CorpseGame[] },
    supabase.from("corpse_games").select(GAME_COLUMNS).eq("mode", "open").eq("status", "active").order("created_at", { ascending: false }).limit(30).returns<CorpseGame[]>(),
    supabase.from("corpse_games").select(GAME_COLUMNS).eq("mode", "open").eq("status", "complete").order("completed_at", { ascending: false }).limit(10).returns<CorpseGame[]>(),
  ]);
  const mine = mineRes.data ?? [];
  const open = openRes.data ?? [];
  const revealed = revealedRes.data ?? [];

  // Leave out open games with someone you've blocked (or who blocked you).
  const { data: blocks } = await createAdminClient().from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
  const blockedIds = new Set((blocks ?? []).map((b) => (b.blocker_id === user.id ? b.blocked_id : b.blocker_id)));
  const openIds = open.map((g) => g.id).filter((id) => !myIds.includes(id));
  const { data: openSeats } = openIds.length ? await supabase.from("corpse_players").select("game_id, user_id").in("game_id", openIds) : { data: [] };
  const tainted = new Set((openSeats ?? []).filter((s) => blockedIds.has(s.user_id)).map((s) => s.game_id));

  const authors = await loadAuthors(user.id, [...mine, ...open].map((g) => g.current_user_id ?? ""));
  return {
    yourTurn: mine.filter((g) => g.status === "active" && g.current_user_id === user.id),
    waiting: mine.filter((g) => g.status === "active" && g.current_user_id !== user.id),
    joinable: open.filter((g) => !myIds.includes(g.id) && !tainted.has(g.id)),
    revealed: [...mine.filter((g) => g.status === "complete"), ...revealed.filter((g) => !myIds.includes(g.id))],
    ended: mine.filter((g) => g.status === "cancelled" || g.status === "stalled"),
    authors: toAuthors(authors),
  };
}

export async function getCorpseGame({ supabase, user }: Ctx, id: string): Promise<CorpseGameDetail | null> {
  if (!isUuid(id)) return null;
  // Hand on a turn that ran out of time before reading the game.
  const { data: due } = await supabase.from("corpse_games").select("id, status, turn_deadline").eq("id", id).maybeSingle();
  if (!due) return null;
  await settleGames([due]);
  const { data: game } = await supabase.from("corpse_games").select(GAME_COLUMNS).eq("id", id).maybeSingle<CorpseGame>();
  if (!game) return null;

  const [{ data: players }, { data: turnRows }] = await Promise.all([
    supabase.from("corpse_players").select("user_id, seat").eq("game_id", id).order("seat"),
    // RLS: your own turns until the reveal, then all of them.
    supabase.from("corpse_turns").select(TURN_COLUMNS).eq("game_id", id).order("position").returns<CorpseTurn[]>(),
  ]);
  const seats = players ?? [];
  const turns = turnRows ?? [];
  const myTurn = game.status === "active" && game.current_user_id === user.id;
  const prev = myTurn ? await previousTurnFor(user.id, game) : null;
  const authors = await loadAuthors(user.id, [game.creator_id, ...seats.map((p) => p.user_id), ...turns.map((t) => t.user_id ?? ""), game.last_missed_by ?? ""]);
  const lastWasMe = turns.some((t) => t.position === game.turns_taken - 1 && t.user_id === user.id);
  const myCount = turns.filter((t) => t.user_id === user.id).length;
  return {
    game,
    seats,
    turns,
    isPlayer: seats.some((p) => p.user_id === user.id),
    myTurn,
    prev,
    possible: prev ? possibleConnections(turnFacts(prev)) : null,
    canClaim: game.mode === "open" && game.status === "active" && !game.current_user_id && !lastWasMe && myCount < OPEN_MAX_PER_PERSON,
    lastWasMe,
    contributors: new Set(turns.map((t) => t.user_id).filter(Boolean)).size,
    authors: toAuthors(authors),
  };
}
