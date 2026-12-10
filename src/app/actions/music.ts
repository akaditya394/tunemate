"use server";

import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/music";

// Thin wrappers: the logic lives in src/server/services/music.ts (also used by /api/v1).
export type { PickablePlaylist, ImportOutcome } from "@/server/services/music";
type Args<F> = F extends (ctx: never, ...args: infer A) => unknown ? A : never;

export async function disconnectMusicAccount(...args: Args<typeof svc.disconnectMusicAccount>) {
  return svc.disconnectMusicAccount(await requireUser(), ...args);
}

export async function listAccountPlaylists(...args: Args<typeof svc.listAccountPlaylists>) {
  return svc.listAccountPlaylists(await requireUser(), ...args);
}

export async function importFromAccount(...args: Args<typeof svc.importFromAccount>) {
  return svc.importFromAccount(await requireUser(), ...args);
}

export async function refreshPlatform(...args: Args<typeof svc.refreshPlatform>) {
  return svc.refreshPlatform(await requireUser(), ...args);
}

export async function setIncludeInAnalysis(...args: Args<typeof svc.setIncludeInAnalysis>) {
  return svc.setIncludeInAnalysis(await requireUser(), ...args);
}
