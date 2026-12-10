"use server";

import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/bins";

// Thin wrappers: the logic lives in src/server/services/bins.ts (also used by /api/v1).
export type { BinMark, BinOwner } from "@/server/services/bins";
type Args<F> = F extends (ctx: never, ...args: infer A) => unknown ? A : never;

export async function markBinTrack(...args: Args<typeof svc.markBinTrack>) {
  return svc.markBinTrack(await requireUser(), ...args);
}

export async function revealBinOwners(...args: Args<typeof svc.revealBinOwners>) {
  return svc.revealBinOwners(await requireUser(), ...args);
}
