/** community: shared by the website's server actions and /api/v1. Moved from src/app/actions/community.ts. */
import { overLimit } from "../rate-limit";
import { revalidatePath } from "next/cache";
import { displayName, notify } from "@/server/push";
import type { Ctx } from "../context";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@tunemate/core/validate";
import { isAdmin, resolveLibrarySongs } from "@/lib/community/server";
import {
  CHALLENGE_SONGS,
  MIXTAPE_MAX,
  MIXTAPE_MIN,
  MIXTAPE_THEMES,
  REPORT_REASONS,
  isReaction,
  type LibrarySong,
  type ReportTarget,
} from "@tunemate/core/community/shared";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const cleanMultiline = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "");
const snap = (s: LibrarySong) => ({ track_id: s.track_id, title: s.title.slice(0, 300), artist: s.artist.slice(0, 300), art_url: s.art_url, url: s.url });

// ---------------------------------------------------------------------------
// Library search (the song picker)
// ---------------------------------------------------------------------------
export async function searchLibrary(ctx: Ctx, query: string): Promise<Result<{ songs: LibrarySong[] }>> {
  const { supabase } = ctx;
  // Strip LIKE wildcards so a search is always literal.
  const q = clean(query, 80).replace(/[%_\\]/g, "");
  const { data, error } = await supabase.rpc("my_library", { q, lim: 40 });
  if (error) return { ok: false, error: "Couldn't search your music right now." };
  return { ok: true, songs: (data ?? []) as LibrarySong[] };
}

// ---------------------------------------------------------------------------
// Mixtape Exchange
// ---------------------------------------------------------------------------
export async function createMixtape(ctx: Ctx, input: {
  title: string;
  description?: string;
  theme: string;
  trackIds: string[];
  recipientIds: string[];
}): Promise<Result<{ id: string }>> {
  const slow = await overLimit(ctx.user.id, "mixtape");
  if (slow) return { ok: false, error: slow };
  const { supabase, user } = ctx;
  const title = clean(input.title, 80);
  const description = cleanMultiline(input.description, 500) || null;
  if (!title) return { ok: false, error: "Give your mixtape a title." };
  if (!MIXTAPE_THEMES.some((t) => t.id === input.theme)) return { ok: false, error: "Pick a theme." };
  const trackIds = [...new Set((input.trackIds ?? []).filter(isUuid))];
  if (trackIds.length < MIXTAPE_MIN || trackIds.length > MIXTAPE_MAX) return { ok: false, error: `A mixtape has ${MIXTAPE_MIN} to ${MIXTAPE_MAX} songs.` };
  const recipientIds = [...new Set((input.recipientIds ?? []).filter(isUuid))].filter((id) => id !== user.id);
  if (!recipientIds.length) return { ok: false, error: "Choose who gets it." };
  if (recipientIds.length > 10) return { ok: false, error: "Send to 10 people at most." };

  const songs = await resolveLibrarySongs(supabase, trackIds);
  if (songs.size !== trackIds.length) return { ok: false, error: "Some songs aren't in your playlists any more. Pick them again." };

  const { data: tape, error } = await supabase
    .from("mixtapes")
    .insert({ creator_id: user.id, title, description, theme: input.theme })
    .select("id")
    .single();
  if (error || !tape) return { ok: false, error: "Couldn't save the mixtape." };

  const { error: tErr } = await supabase
    .from("mixtape_tracks")
    .insert(trackIds.map((id, position) => ({ mixtape_id: tape.id, position, ...snap(songs.get(id)!) })));
  const { error: rErr } = tErr
    ? { error: tErr }
    : await supabase.from("mixtape_recipients").insert(recipientIds.map((recipient_id) => ({ mixtape_id: tape.id, recipient_id })));
  if (tErr || rErr) {
    await supabase.from("mixtapes").delete().eq("id", tape.id);
    // RLS only lets you send to matches and connections who haven't blocked you.
    return { ok: false, error: tErr ? "Couldn't save the songs." : "You can only send mixtapes to your matches and connections." };
  }
  revalidatePath("/community/mixtapes");
  revalidatePath("/community");
  notify(recipientIds, { kind: "mixtape", from: await displayName(user.id), mixtapeId: tape.id, title });
  return { ok: true, id: tape.id };
}

export async function deleteMixtape(ctx: Ctx, id: string): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid mixtape." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("mixtapes").delete({ count: "exact" }).eq("id", id).eq("creator_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath("/community/mixtapes");
  return { ok: true };
}

export async function respondToMixtape(ctx: Ctx, id: string, text: string): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(id)) return { ok: false, error: "Invalid mixtape." };
  const response = cleanMultiline(text, 1000);
  if (!response) return { ok: false, error: "Write something back first." };
  const { supabase, user } = ctx;
  const { data, error } = await supabase
    .from("mixtape_recipients")
    .update({ response, responded_at: new Date().toISOString() })
    .eq("mixtape_id", id)
    .eq("recipient_id", user.id)
    .select("mixtape_id");
  if (error || !data?.length) return { ok: false, error: "Couldn't send your reply." };
  revalidatePath(`/community/mixtapes/${id}`);
  return { ok: true };
}

export async function setMixtapeSaved(ctx: Ctx, id: string, saved: boolean): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid mixtape." };
  const { supabase, user } = ctx;
  const { data, error } = await supabase
    .from("mixtape_recipients")
    .update({ saved: Boolean(saved) })
    .eq("mixtape_id", id)
    .eq("recipient_id", user.id)
    .select("mixtape_id");
  if (error || !data?.length) return { ok: false, error: "Couldn't update your shelf." };
  revalidatePath(`/community/mixtapes/${id}`);
  revalidatePath(`/u/${user.id}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Reactions (one per member per item; the same emoji again removes it)
// ---------------------------------------------------------------------------
export async function react(ctx: Ctx, 
  kind: "mixtape" | "sotd" | "submission",
  targetId: string,
  emoji: string | null,
  position = 0,
): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "react");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(targetId) || (emoji !== null && !isReaction(emoji))) return { ok: false, error: "Invalid reaction." };
  const { supabase, user } = ctx;
  const table = kind === "mixtape" ? "mixtape_reactions" : kind === "sotd" ? "sotd_reactions" : "submission_reactions";
  const keyCol = kind === "mixtape" ? "mixtape_id" : kind === "sotd" ? "post_id" : "submission_id";
  const pos = Math.max(0, Math.min(9, Math.trunc(Number(position) || 0)));
  const keys: Record<string, unknown> = { [keyCol]: targetId, user_id: user.id, ...(kind === "mixtape" ? { position: pos } : {}) };

  let query = supabase.from(table).delete().eq(keyCol, targetId).eq("user_id", user.id);
  if (kind === "mixtape") query = query.eq("position", pos);
  if (emoji === null) {
    const { error } = await query;
    return error ? { ok: false, error: "Couldn't remove your reaction." } : { ok: true };
  }
  const conflict = kind === "mixtape" ? "mixtape_id,position,user_id" : `${keyCol},user_id`;
  const { error } = await supabase.from(table).upsert({ ...keys, emoji }, { onConflict: conflict });
  return error ? { ok: false, error: "Couldn't react to that." } : { ok: true };
}

// ---------------------------------------------------------------------------
// Song of the Day
// ---------------------------------------------------------------------------
export async function postSongOfDay(ctx: Ctx, trackId: string, note?: string): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(trackId)) return { ok: false, error: "Pick a song from your playlists." };
  const { supabase, user } = ctx;
  const song = (await resolveLibrarySongs(supabase, [trackId])).get(trackId);
  if (!song) return { ok: false, error: "That song isn't in your playlists." };
  const { error } = await supabase.from("song_of_day").insert({ user_id: user.id, ...snap(song), note: cleanMultiline(note, 280) || null });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "You've already shared today's song. Come back tomorrow!" };
    return { ok: false, error: "Couldn't post your song." };
  }
  revalidatePath("/community/today");
  revalidatePath("/community");
  return { ok: true };
}

export async function deleteSongOfDay(ctx: Ctx, id: string): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid post." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("song_of_day").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath("/community/today");
  return { ok: true };
}

export async function replyWithSong(ctx: Ctx, postId: string, trackId: string, note?: string): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(postId) || !isUuid(trackId)) return { ok: false, error: "Pick a song from your playlists." };
  const { supabase, user } = ctx;
  const song = (await resolveLibrarySongs(supabase, [trackId])).get(trackId);
  if (!song) return { ok: false, error: "That song isn't in your playlists." };
  const { error } = await supabase.from("sotd_replies").insert({ post_id: postId, user_id: user.id, ...snap(song), note: clean(note, 200) || null });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "You've already sent a song back to this one." };
    return { ok: false, error: "Couldn't send your song." };
  }
  revalidatePath("/community/today");
  return { ok: true };
}

export async function deleteSongReply(ctx: Ctx, id: string): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid reply." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("sotd_replies").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath("/community/today");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Hot Takes
// ---------------------------------------------------------------------------
export async function postHotTake(ctx: Ctx, body: string): Promise<Result<{ id: string }>> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  const text = clean(body, 280);
  if (text.length < 8) return { ok: false, error: "Give it a bit more: at least 8 characters." };
  const { supabase, user } = ctx;
  // Light flood control: 5 takes per hour.
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await supabase.from("hot_takes").select("id", { head: true, count: "exact" }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= 5) return { ok: false, error: "That's a lot of takes for one hour. Let these simmer first." };
  const { data, error } = await supabase.from("hot_takes").insert({ user_id: user.id, body: text }).select("id").single();
  if (error || !data) return { ok: false, error: "Couldn't post your take." };
  revalidatePath("/community/takes");
  revalidatePath("/community");
  return { ok: true, id: data.id };
}

export async function voteHotTake(ctx: Ctx, takeId: string, agree: boolean | null): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "react");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(takeId)) return { ok: false, error: "Invalid take." };
  const { supabase, user } = ctx;
  if (agree === null) {
    await supabase.from("hot_take_votes").delete().eq("take_id", takeId).eq("user_id", user.id);
  } else {
    const { error } = await supabase.from("hot_take_votes").upsert({ take_id: takeId, user_id: user.id, agree: Boolean(agree) }, { onConflict: "take_id,user_id" });
    if (error) return { ok: false, error: "Couldn't record your vote." };
  }
  revalidatePath("/community/takes");
  revalidatePath(`/community/takes/${takeId}`);
  return { ok: true };
}

export async function commentOnTake(ctx: Ctx, takeId: string, body: string, parentId?: string | null): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(takeId) || (parentId && !isUuid(parentId))) return { ok: false, error: "Invalid take." };
  const text = cleanMultiline(body, 500);
  if (!text) return { ok: false, error: "Write something first." };
  const { supabase, user } = ctx;
  if (parentId) {
    // Replies go one level deep: replying to a reply threads under its parent.
    const { data: parent } = await supabase.from("hot_take_comments").select("id, parent_id, take_id").eq("id", parentId).maybeSingle();
    if (!parent || parent.take_id !== takeId) return { ok: false, error: "That comment is gone." };
    parentId = parent.parent_id ?? parent.id;
  }
  const { error } = await supabase.from("hot_take_comments").insert({ take_id: takeId, user_id: user.id, body: text, parent_id: parentId ?? null });
  if (error) return { ok: false, error: "Couldn't post your comment." };
  revalidatePath(`/community/takes/${takeId}`);
  revalidatePath("/community/takes");
  return { ok: true };
}

export async function deleteHotTake(ctx: Ctx, id: string): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid take." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("hot_takes").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath("/community/takes");
  return { ok: true };
}

export async function deleteTakeComment(ctx: Ctx, id: string, takeId: string): Promise<Result> {
  if (!isUuid(id) || !isUuid(takeId)) return { ok: false, error: "Invalid comment." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("hot_take_comments").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath(`/community/takes/${takeId}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 5-Song Challenge
// ---------------------------------------------------------------------------
export async function submitChallenge(ctx: Ctx, challengeId: string, entries: { trackId: string; note?: string }[]): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(challengeId)) return { ok: false, error: "Invalid challenge." };
  const ids = (entries ?? []).map((e) => e.trackId).filter(isUuid);
  if (ids.length !== CHALLENGE_SONGS || new Set(ids).size !== CHALLENGE_SONGS) return { ok: false, error: `Pick exactly ${CHALLENGE_SONGS} different songs.` };
  const { supabase, user } = ctx;
  const songs = await resolveLibrarySongs(supabase, ids);
  if (songs.size !== CHALLENGE_SONGS) return { ok: false, error: "Some songs aren't in your playlists any more. Pick them again." };

  const { data: sub, error } = await supabase.from("challenge_submissions").insert({ challenge_id: challengeId, user_id: user.id }).select("id").single();
  if (error || !sub) {
    if (error?.code === "23505") return { ok: false, error: "You've already entered this challenge." };
    return { ok: false, error: "This challenge isn't open for entries." };
  }
  const { error: tErr } = await supabase.from("challenge_tracks").insert(
    entries.map((e, position) => ({ submission_id: sub.id, position, ...snap(songs.get(e.trackId)!), note: clean(e.note, 140) || null })),
  );
  if (tErr) {
    await supabase.from("challenge_submissions").delete().eq("id", sub.id);
    return { ok: false, error: "Couldn't save your songs." };
  }
  revalidatePath(`/community/challenges/${challengeId}`);
  revalidatePath("/community/challenges");
  return { ok: true };
}

export async function withdrawSubmission(ctx: Ctx, id: string, challengeId: string): Promise<Result> {
  if (!isUuid(id) || !isUuid(challengeId)) return { ok: false, error: "Invalid entry." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("challenge_submissions").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath(`/community/challenges/${challengeId}`);
  return { ok: true };
}

export async function commentOnSubmission(ctx: Ctx, submissionId: string, challengeId: string, body: string): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "post");
  if (slow) return { ok: false, error: slow };
  if (!isUuid(submissionId) || !isUuid(challengeId)) return { ok: false, error: "Invalid entry." };
  const text = cleanMultiline(body, 500);
  if (!text) return { ok: false, error: "Write something first." };
  const { supabase, user } = ctx;
  const { error } = await supabase.from("submission_comments").insert({ submission_id: submissionId, user_id: user.id, body: text });
  if (error) return { ok: false, error: "Couldn't post your comment." };
  revalidatePath(`/community/challenges/${challengeId}`);
  return { ok: true };
}

export async function deleteSubmissionComment(ctx: Ctx, id: string, challengeId: string): Promise<Result> {
  if (!isUuid(id) || !isUuid(challengeId)) return { ok: false, error: "Invalid comment." };
  const { supabase, user } = ctx;
  const { error, count } = await supabase.from("submission_comments").delete({ count: "exact" }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  if (!count) return { ok: false, error: "That's already gone, or it isn't yours." };
  revalidatePath(`/community/challenges/${challengeId}`);
  return { ok: true };
}

export async function createChallenge(ctx: Ctx, input: { title: string; description?: string; startsAt: string; days: number }): Promise<Result<{ id: string }>> {
  const { supabase, user } = ctx;
  if (!(await isAdmin(supabase, user.id))) return { ok: false, error: "Only admins can create challenges." };
  const title = clean(input.title, 100);
  if (title.length < 4) return { ok: false, error: "Give the challenge a title." };
  const start = new Date(input.startsAt);
  if (Number.isNaN(start.getTime())) return { ok: false, error: "Pick a start date." };
  const days = Math.trunc(Number(input.days));
  if (!(days >= 1 && days <= 30)) return { ok: false, error: "A challenge runs 1 to 30 days." };
  const end = new Date(start.getTime() + days * 86400_000);
  const { data, error } = await supabase
    .from("challenges")
    .insert({ title, description: clean(input.description, 400) || null, starts_at: start.toISOString(), ends_at: end.toISOString(), created_by: user.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Couldn't create the challenge." };
  revalidatePath("/community/challenges");
  revalidatePath("/community");
  return { ok: true, id: data.id };
}

export async function deleteChallenge(ctx: Ctx, id: string): Promise<Result> {
  if (!isUuid(id)) return { ok: false, error: "Invalid challenge." };
  const { supabase, user } = ctx;
  if (!(await isAdmin(supabase, user.id))) return { ok: false, error: "Only admins can delete challenges." };
  const { error } = await supabase.from("challenges").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete it." };
  revalidatePath("/community/challenges");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Reports and moderation
// ---------------------------------------------------------------------------
const TARGETS: Record<ReportTarget, string> = {
  hot_take: "hot_takes",
  hot_take_comment: "hot_take_comments",
  song_of_day: "song_of_day",
  challenge_submission: "challenge_submissions",
  submission_comment: "submission_comments",
};

export async function reportContent(ctx: Ctx, type: ReportTarget, targetId: string, reason: string, details?: string): Promise<Result> {
  const slow = await overLimit(ctx.user.id, "report");
  if (slow) return { ok: false, error: slow };
  if (!(type in TARGETS) || !isUuid(targetId)) return { ok: false, error: "Invalid report." };
  if (!REPORT_REASONS.some((r) => r.id === reason)) return { ok: false, error: "Pick a reason." };
  const { supabase, user } = ctx;
  // Only things the reporter can actually see can be reported.
  const { data: visible } = await supabase.from(TARGETS[type]).select("id").eq("id", targetId).maybeSingle();
  if (!visible) return { ok: false, error: "That post is gone." };
  const { error } = await supabase
    .from("content_reports")
    .insert({ reporter_id: user.id, target_type: type, target_id: targetId, reason, details: clean(details, 500) || null });
  if (error && error.code !== "23505") return { ok: false, error: "Couldn't send the report." };
  return { ok: true };
}

export async function moderateReport(ctx: Ctx, reportId: string, action: "hide" | "dismiss"): Promise<Result> {
  if (!isUuid(reportId) || !["hide", "dismiss"].includes(action)) return { ok: false, error: "Invalid action." };
  const { supabase, user } = ctx;
  if (!(await isAdmin(supabase, user.id))) return { ok: false, error: "Admins only." };
  const admin = createAdminClient();
  const { data: report } = await admin.from("content_reports").select("target_type, target_id").eq("id", reportId).maybeSingle();
  if (!report) return { ok: false, error: "Report not found." };
  if (action === "hide") {
    const table = TARGETS[report.target_type as ReportTarget];
    if (table === "song_of_day") await admin.from(table).delete().eq("id", report.target_id);
    else await admin.from(table).update({ hidden: true }).eq("id", report.target_id);
  }
  // Every open report about the same item is settled together.
  await admin
    .from("content_reports")
    .update({ status: action === "hide" ? "actioned" : "dismissed" })
    .eq("target_type", report.target_type)
    .eq("target_id", report.target_id)
    .eq("status", "open");
  revalidatePath("/community/admin");
  return { ok: true };
}
