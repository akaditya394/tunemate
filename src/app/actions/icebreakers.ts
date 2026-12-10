"use server";

import { requireUser } from "@/lib/supabase/server";
import * as svc from "@/server/services/icebreakers";

export async function getIcebreakers(otherId: string, refresh = false) {
  return svc.getIcebreakers(await requireUser(), otherId, refresh);
}

export async function sendIcebreaker(otherId: string, key: string) {
  return svc.sendIcebreaker(await requireUser(), otherId, key);
}
