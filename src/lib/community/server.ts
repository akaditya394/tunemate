/** Server-side helpers for community features. Never import from client components. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Author, LibrarySong } from "@tunemate/core/community/shared";

/**
 * Names and avatars of the people behind posts the viewer can already see. Profiles of
 * members who are off the radio aren't readable through RLS, but a name on their own public
 * post is fine to show; only id, name and avatar are read, never anything else.
 */
export async function loadAuthors(viewerId: string, ids: string[]): Promise<Map<string, Author>> {
  const unique = [...new Set(ids.filter(Boolean))];
  const out = new Map<string, Author>();
  if (!unique.length) return out;
  const admin = createAdminClient();
  const [{ data: profiles }, { data: conns }] = await Promise.all([
    admin.from("profiles").select("id, display_name, avatar_url, discoverable").in("id", unique),
    admin
      .from("connections")
      .select("requester_id, addressee_id")
      .in("status", ["pending", "accepted"])
      .or(`requester_id.eq.${viewerId},addressee_id.eq.${viewerId}`),
  ]);
  const connected = new Set((conns ?? []).map((c) => (c.requester_id === viewerId ? c.addressee_id : c.requester_id)));
  for (const p of profiles ?? []) {
    out.set(p.id, {
      id: p.id,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      linkable: p.id === viewerId || p.discoverable || connected.has(p.id),
    });
  }
  return out;
}

export const unknownAuthor = (id: string): Author => ({ id, display_name: "A listener", avatar_url: null, linkable: false });

/** Looks songs up in the viewer's own library (RLS: only their playlists). Missing ids are dropped. */
export async function resolveLibrarySongs(supabase: SupabaseClient, ids: string[]): Promise<Map<string, LibrarySong>> {
  const out = new Map<string, LibrarySong>();
  if (!ids.length) return out;
  const { data } = await supabase.rpc("my_library", { q: "", ids, lim: 100 });
  for (const r of (data ?? []) as LibrarySong[]) out.set(r.track_id, r);
  return out;
}

export interface Sendable {
  id: string;
  display_name: string;
  avatar_url: string | null;
  score: number | null;
  connected: boolean;
}
type P = { id: string; display_name: string; avatar_url: string | null } | null;

/** People you can send things to (mixtapes, game invites): your matches and accepted connections. */
export async function loadSendablePeople(supabase: SupabaseClient, userId: string): Promise<Sendable[]> {
  const [{ data: matches }, { data: conns }] = await Promise.all([
    supabase
      .from("matches")
      .select("other_id, score, profiles!matches_other_id_fkey!inner(id, display_name, avatar_url)")
      .eq("user_id", userId)
      .order("score", { ascending: false })
      .limit(50)
      .returns<{ other_id: string; score: number; profiles: P }[]>(),
    supabase
      .from("connections")
      .select(
        "requester_id, addressee_id, requester:profiles!connections_requester_id_fkey(id, display_name, avatar_url), addressee:profiles!connections_addressee_id_fkey(id, display_name, avatar_url)",
      )
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .eq("status", "accepted")
      .returns<{ requester_id: string; addressee_id: string; requester: P; addressee: P }[]>(),
  ]);
  const people = new Map<string, Sendable>();
  for (const c of conns ?? []) {
    const p = c.requester_id === userId ? c.addressee : c.requester;
    if (p) people.set(p.id, { ...p, score: null, connected: true });
  }
  for (const m of matches ?? []) {
    if (!m.profiles) continue;
    const prev = people.get(m.other_id);
    people.set(m.other_id, { ...m.profiles, score: m.score, connected: prev?.connected ?? false });
  }
  return [...people.values()].sort((a, b) => Number(b.connected) - Number(a.connected) || (b.score ?? 0) - (a.score ?? 0));
}

export async function isAdmin(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await supabase.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}
