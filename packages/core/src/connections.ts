import type { SupabaseClient } from "@supabase/supabase-js";
/** What the viewer can do about another member, derived from the connection row between them. */
export type ConnectionState =
  | { kind: "none" }
  | { kind: "outgoing" }
  | { kind: "incoming"; connectionId: string }
  | { kind: "connected"; connectionId: string }
  | { kind: "unavailable" };

export interface ConnectionRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "declined" | "blocked";
}

/** All of the current user's connections, keyed by the other person's id. */
export async function loadConnectionMap(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("connections")
    .select("id, requester_id, addressee_id, status")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  const map = new Map<string, ConnectionRow>();
  for (const c of (data ?? []) as ConnectionRow[]) {
    map.set(c.requester_id === userId ? c.addressee_id : c.requester_id, c);
  }
  return map;
}

export function connectionState(c: ConnectionRow | undefined, userId: string): ConnectionState {
  if (!c) return { kind: "none" };
  if (c.status === "accepted") return { kind: "connected", connectionId: c.id };
  if (c.status === "pending") {
    return c.requester_id === userId ? { kind: "outgoing" } : { kind: "incoming", connectionId: c.id };
  }
  // Declined requests look "sent" to the requester so a decline is never broadcast.
  if (c.status === "declined" && c.requester_id === userId) return { kind: "outgoing" };
  return { kind: "unavailable" };
}
