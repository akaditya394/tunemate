"use server";

import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/community";
import * as moderation from "@/server/services/moderation";

// Thin wrappers: the logic lives in src/server/services/community.ts (also used by /api/v1).
export type { Result } from "@/server/services/community";
type Args<F> = F extends (ctx: never, ...args: infer A) => unknown ? A : never;

export async function searchLibrary(...args: Args<typeof svc.searchLibrary>) {
  return svc.searchLibrary(await requireUser(), ...args);
}

export async function createMixtape(...args: Args<typeof svc.createMixtape>) {
  return svc.createMixtape(await requireUser(), ...args);
}

export async function deleteMixtape(...args: Args<typeof svc.deleteMixtape>) {
  return svc.deleteMixtape(await requireUser(), ...args);
}

export async function respondToMixtape(...args: Args<typeof svc.respondToMixtape>) {
  return svc.respondToMixtape(await requireUser(), ...args);
}

export async function setMixtapeSaved(...args: Args<typeof svc.setMixtapeSaved>) {
  return svc.setMixtapeSaved(await requireUser(), ...args);
}

export async function react(...args: Args<typeof svc.react>) {
  return svc.react(await requireUser(), ...args);
}

export async function postSongOfDay(...args: Args<typeof svc.postSongOfDay>) {
  return svc.postSongOfDay(await requireUser(), ...args);
}

export async function deleteSongOfDay(...args: Args<typeof svc.deleteSongOfDay>) {
  return svc.deleteSongOfDay(await requireUser(), ...args);
}

export async function replyWithSong(...args: Args<typeof svc.replyWithSong>) {
  return svc.replyWithSong(await requireUser(), ...args);
}

export async function deleteSongReply(...args: Args<typeof svc.deleteSongReply>) {
  return svc.deleteSongReply(await requireUser(), ...args);
}

export async function postHotTake(...args: Args<typeof svc.postHotTake>) {
  return svc.postHotTake(await requireUser(), ...args);
}

export async function voteHotTake(...args: Args<typeof svc.voteHotTake>) {
  return svc.voteHotTake(await requireUser(), ...args);
}

export async function commentOnTake(...args: Args<typeof svc.commentOnTake>) {
  return svc.commentOnTake(await requireUser(), ...args);
}

export async function deleteHotTake(...args: Args<typeof svc.deleteHotTake>) {
  return svc.deleteHotTake(await requireUser(), ...args);
}

export async function deleteTakeComment(...args: Args<typeof svc.deleteTakeComment>) {
  return svc.deleteTakeComment(await requireUser(), ...args);
}

export async function submitChallenge(...args: Args<typeof svc.submitChallenge>) {
  return svc.submitChallenge(await requireUser(), ...args);
}

export async function withdrawSubmission(...args: Args<typeof svc.withdrawSubmission>) {
  return svc.withdrawSubmission(await requireUser(), ...args);
}

export async function commentOnSubmission(...args: Args<typeof svc.commentOnSubmission>) {
  return svc.commentOnSubmission(await requireUser(), ...args);
}

export async function deleteSubmissionComment(...args: Args<typeof svc.deleteSubmissionComment>) {
  return svc.deleteSubmissionComment(await requireUser(), ...args);
}

export async function createChallenge(...args: Args<typeof svc.createChallenge>) {
  return svc.createChallenge(await requireUser(), ...args);
}

export async function deleteChallenge(...args: Args<typeof svc.deleteChallenge>) {
  return svc.deleteChallenge(await requireUser(), ...args);
}

export async function reportContent(...args: Args<typeof svc.reportContent>) {
  return svc.reportContent(await requireUser(), ...args);
}

export async function moderateReport(...args: Args<typeof svc.moderateReport>) {
  return svc.moderateReport(await requireUser(), ...args);
}

export async function settlePersonReport(reportId: string, action: "resolve" | "dismiss") {
  return moderation.settlePersonReport(await requireUser(), reportId, action);
}
