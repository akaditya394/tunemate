/** corpse: shared by the website's server actions and /api/v1. Moved from src/app/actions/corpse.ts. */
import { overLimit } from "../rate-limit";
import { revalidatePath } from "next/cache";
import type { Ctx } from "../context";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@tunemate/core/validate";
import { resolveLibrarySongs } from "@/lib/community/server";
import {
  CORPSE_LENGTH,
  EXPLANATION_MAX,
  EXPLANATION_MIN,
  MAX_FRIENDS,
  TURN_HOURS,
  checkConnection,
  isConnectionType,
  isCorpseMode,
  type CorpseMode,
} from "@tunemate/core/corpse/shared";
import { alreadyPlayed, blockedWithPlayers, songFacts, turnFacts, GAME_COLUMNS, TURN_COLUMNS, type CorpseGame, type CorpseTurn } from "@/lib/corpse/server";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

function refresh(id?: string) {
  revalidatePath("/community/corpse");
  revalidatePath("/community");
  if (id) revalidatePath(`/community/corpse/${id}`);
}

const PLAY_ERRORS: Record<string, string> = {
  closed: "This game has finished.",
  not_your_turn: "It's not your turn any more. Someone else has it now.",
  stale: "Someone added a song while you were choosing. Have a look at the new one.",
};

/** Start a game with its opening song. Invited players must be your matches or connections. */
export async function createCorpse(ctx: Ctx, input: {
  theme?: string;
  mode: CorpseMode;
  turnHours: number;
  inviteeIds: string[];
  firstTrackId: string;
}): Promise<Result<{ id: string }>> {
  const slow = await overLimit(ctx.user.id, "corpse");
  if (slow) return { ok: false, error: slow };
  const { supabase, user } = ctx;
  const theme = clean(input.theme, 80) || null;
  if (theme && theme.length < 2) return { ok: false, error: "Make the theme a little longer, or leave it blank." };
  if (!isCorpseMode(input.mode)) return { ok: false, error: "Pick how people join." };
  if (!(TURN_HOURS as readonly number[]).includes(input.turnHours)) return { ok: false, error: "Pick how long each turn lasts." };
  const invitees = [...new Set((input.inviteeIds ?? []).filter(isUuid))].filter((id) => id !== user.id);
  if (input.mode === "duo" && invitees.length !== 1) return { ok: false, error: "Pick one person to play with." };
  if (input.mode === "friends" && (invitees.length < 2 || invitees.length > MAX_FRIENDS)) return { ok: false, error: `Pick 2 to ${MAX_FRIENDS} people.` };
  if (input.mode === "open" && invitees.length) return { ok: false, error: "Open games don't have invites." };
  if (!isUuid(input.firstTrackId)) return { ok: false, error: "Pick the opening song." };

  // Same rule as mixtapes: only people you've matched or connected with, and no blocks.
  const allowed = await Promise.all(invitees.map((other) => supabase.rpc("can_send_to", { uid: user.id, other })));
  if (allowed.some((r) => r.error || r.data !== true)) return { ok: false, error: "You can only invite your matches and connections." };

  const songs = await resolveLibrarySongs(supabase, [input.firstTrackId]);
  const song = songs.get(input.firstTrackId);
  if (!song) return { ok: false, error: "That song isn't in your playlists any more. Pick it again." };
  const admin = createAdminClient();
  const facts = await songFacts(admin, song.track_id);

  const { data: game, error } = await admin
    .from("corpse_games")
    .insert({ creator_id: user.id, theme, mode: input.mode, turn_hours: input.turnHours, current_user_id: user.id, turn_deadline: new Date(Date.now() + 3_600_000).toISOString() })
    .select("id")
    .single();
  if (error || !game) return { ok: false, error: "Couldn't start the game." };
  const { error: pErr } = await admin.from("corpse_players").insert([user.id, ...invitees].map((user_id, seat) => ({ game_id: game.id, user_id, seat })));
  const { data: played, error: tErr } = pErr
    ? { data: null, error: pErr }
    : await admin.rpc("corpse_play", {
        gid: game.id,
        uid: user.id,
        pos: 0,
        p_track_id: song.track_id,
        p_title: song.title.slice(0, 300),
        p_artist: song.artist.slice(0, 300),
        p_art: song.art_url,
        p_url: song.url,
        p_year: facts?.year ?? null,
        p_genres: facts?.families ?? [],
        p_artist_key: facts?.artistKeys.join("|") ?? null,
        p_connection: null,
        p_explanation: null,
      });
  if (pErr || tErr || played !== "ok") {
    await admin.from("corpse_games").delete().eq("id", game.id);
    return { ok: false, error: "Couldn't start the game." };
  }
  refresh(game.id);
  return { ok: true, id: game.id };
}

/** Open games: take the next turn (it's yours until the deadline). */
export async function claimCorpseTurn(ctx: Ctx, gameId: string): Promise<Result> {
  const { user } = ctx;
  if (!isUuid(gameId)) return { ok: false, error: "Game not found." };
  const admin = createAdminClient();
  if (await blockedWithPlayers(admin, gameId, user.id)) return { ok: false, error: "You can't join this game." };
  const { data, error } = await admin.rpc("corpse_claim", { gid: gameId, uid: user.id });
  if (error) return { ok: false, error: "Couldn't take the turn. Try again." };
  const msg: Record<string, string> = {
    closed: "This game isn't taking turns any more.",
    taken: "Someone else just took this turn. Try again later.",
    just_played: "You added the last song. Let someone else go next.",
    limit: "You've added 3 songs to this one already. Leave room for others!",
  };
  if (data !== "ok") return { ok: false, error: msg[data as string] ?? "Couldn't take the turn." };
  refresh(gameId);
  return { ok: true };
}

/** Add your song. Only the current player can; the link to the previous song is checked against the music data. */
export async function playCorpseTurn(ctx: Ctx, input: {
  gameId: string;
  position: number;
  trackId: string;
  connection: string;
  explanation: string;
}): Promise<Result<{ complete: boolean }>> {
  const { supabase, user } = ctx;
  if (!isUuid(input.gameId) || !isUuid(input.trackId)) return { ok: false, error: "Pick a song from your playlists." };
  if (!isConnectionType(input.connection)) return { ok: false, error: "Say how your song connects." };
  const explanation = clean(input.explanation, EXPLANATION_MAX);
  if (explanation.length < EXPLANATION_MIN) return { ok: false, error: "Add a few words on how they connect." };
  const position = Number(input.position);
  if (!Number.isInteger(position) || position < 1 || position >= CORPSE_LENGTH) return { ok: false, error: "That turn doesn't exist." };

  const admin = createAdminClient();
  const { data: game } = await admin.from("corpse_games").select(GAME_COLUMNS).eq("id", input.gameId).maybeSingle<CorpseGame>();
  if (!game) return { ok: false, error: "Game not found." };
  if (game.status !== "active") return { ok: false, error: PLAY_ERRORS.closed };
  if (game.current_user_id !== user.id) return { ok: false, error: PLAY_ERRORS.not_your_turn };
  if (game.turns_taken !== position) return { ok: false, error: PLAY_ERRORS.stale };

  const song = (await resolveLibrarySongs(supabase, [input.trackId])).get(input.trackId);
  if (!song) return { ok: false, error: "That song isn't in your playlists any more. Pick it again." };
  const { data: prev } = await admin
    .from("corpse_turns")
    .select(TURN_COLUMNS)
    .eq("game_id", game.id)
    .eq("position", position - 1)
    .maybeSingle<CorpseTurn>();
  if (!prev) return { ok: false, error: PLAY_ERRORS.stale };
  if (await alreadyPlayed(game.id, song.track_id, song.title, song.artist)) return { ok: false, error: "That song is already in this playlist. Pick another." };

  const facts = await songFacts(admin, song.track_id);
  if (!facts) return { ok: false, error: "That song isn't available any more. Pick another." };
  const problem = checkConnection(turnFacts(prev), facts, input.connection);
  if (problem) return { ok: false, error: problem };

  const { data, error } = await admin.rpc("corpse_play", {
    gid: game.id,
    uid: user.id,
    pos: position,
    p_track_id: song.track_id,
    p_title: song.title.slice(0, 300),
    p_artist: song.artist.slice(0, 300),
    p_art: song.art_url,
    p_url: song.url,
    p_year: facts.year,
    p_genres: facts.families,
    p_artist_key: facts.artistKeys.join("|") || null,
    p_connection: input.connection,
    p_explanation: explanation,
  });
  if (error) return { ok: false, error: "Couldn't add your song. Try again." };
  if (data !== "ok" && data !== "complete") return { ok: false, error: PLAY_ERRORS[data as string] ?? "Couldn't add your song." };
  refresh(game.id);
  return { ok: true, complete: data === "complete" };
}

/** The creator can call a game off while it's running. Songs already played stay with their players. */
export async function cancelCorpse(ctx: Ctx, gameId: string): Promise<Result> {
  const { user } = ctx;
  if (!isUuid(gameId)) return { ok: false, error: "Game not found." };
  const { data, error } = await createAdminClient()
    .from("corpse_games")
    .update({ status: "cancelled", ended_at: new Date().toISOString(), current_user_id: null, turn_deadline: null })
    .eq("id", gameId)
    .eq("creator_id", user.id)
    .eq("status", "active")
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Only the person who started a running game can cancel it." };
  refresh(gameId);
  return { ok: true };
}
