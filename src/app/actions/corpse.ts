"use server";

import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/corpse";

// Thin wrappers: the logic lives in src/server/services/corpse.ts (also used by /api/v1).

type Args<F> = F extends (ctx: never, ...args: infer A) => unknown ? A : never;

export async function createCorpse(...args: Args<typeof svc.createCorpse>) {
  return svc.createCorpse(await requireUser(), ...args);
}

export async function claimCorpseTurn(...args: Args<typeof svc.claimCorpseTurn>) {
  return svc.claimCorpseTurn(await requireUser(), ...args);
}

export async function playCorpseTurn(...args: Args<typeof svc.playCorpseTurn>) {
  return svc.playCorpseTurn(await requireUser(), ...args);
}

export async function cancelCorpse(...args: Args<typeof svc.cancelCorpse>) {
  return svc.cancelCorpse(await requireUser(), ...args);
}
