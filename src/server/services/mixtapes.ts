/** Mixtape reads, shared by the website's pages and /api/v1. Writes live in ./community. */
import { loadAuthors, loadSendablePeople } from "@/lib/community/server";
import { isUuid } from "@tunemate/core/validate";
import { toAuthors, type MixtapeDetail, type Mixtapes, type Sendable, type TapeCover, type TapeRecipient, type TapeTrack } from "@tunemate/core/api/community";
import type { Ctx } from "../context";

const byPos = (t: TapeCover[]) => [...t].sort((a, b) => a.position - b.position);

export async function getMixtapes({ supabase, user }: Ctx): Promise<Mixtapes> {
  type Received = {
    mixtape_id: string;
    sent_at: string;
    seen_at: string | null;
    saved: boolean;
    response: string | null;
    mixtapes: { id: string; title: string; theme: string; creator_id: string; mixtape_tracks: TapeCover[] } | null;
  };
  type Sent = {
    id: string;
    title: string;
    theme: string;
    created_at: string;
    mixtape_tracks: TapeCover[];
    mixtape_recipients: { recipient_id: string; seen_at: string | null; response: string | null }[];
  };
  const [{ data: received }, { data: sent }] = await Promise.all([
    supabase
      .from("mixtape_recipients")
      .select("mixtape_id, sent_at, seen_at, saved, response, mixtapes(id, title, theme, creator_id, mixtape_tracks(position, art_url, title, artist))")
      .eq("recipient_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(60)
      .returns<Received[]>(),
    supabase
      .from("mixtapes")
      .select("id, title, theme, created_at, mixtape_tracks(position, art_url, title, artist), mixtape_recipients(recipient_id, seen_at, response)")
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60)
      .returns<Sent[]>(),
  ]);
  const inbox = (received ?? []).filter((r) => r.mixtapes);
  const out = sent ?? [];
  const authors = await loadAuthors(user.id, [...inbox.map((r) => r.mixtapes!.creator_id), ...out.flatMap((m) => m.mixtape_recipients.map((r) => r.recipient_id))]);
  return {
    received: inbox.map((r) => ({
      id: r.mixtapes!.id,
      title: r.mixtapes!.title,
      theme: r.mixtapes!.theme,
      creator_id: r.mixtapes!.creator_id,
      covers: byPos(r.mixtapes!.mixtape_tracks),
      sent_at: r.sent_at,
      seen_at: r.seen_at,
      saved: r.saved,
      replied: Boolean(r.response),
    })),
    // Replies themselves are only shown on the tape's own page; the list just counts them.
    sent: out.map((m) => ({
      id: m.id,
      title: m.title,
      theme: m.theme,
      created_at: m.created_at,
      covers: byPos(m.mixtape_tracks),
      recipients: m.mixtape_recipients.map((r) => ({ recipient_id: r.recipient_id, seen_at: r.seen_at, replied: Boolean(r.response) })),
    })),
    unseen: inbox.filter((r) => !r.seen_at).length,
    authors: toAuthors(authors),
  };
}

export async function getMixtape({ supabase, user }: Ctx, id: string): Promise<MixtapeDetail | null> {
  if (!isUuid(id)) return null;
  const { data: tape } = await supabase.from("mixtapes").select("id, creator_id, title, description, theme, created_at").eq("id", id).maybeSingle();
  if (!tape) return null;
  const [{ data: tracks }, { data: recipients }, { data: reactions }] = await Promise.all([
    supabase.from("mixtape_tracks").select("position, track_id, title, artist, art_url, url").eq("mixtape_id", id).order("position").returns<TapeTrack[]>(),
    supabase.from("mixtape_recipients").select("recipient_id, sent_at, seen_at, saved, response, responded_at").eq("mixtape_id", id).returns<TapeRecipient[]>(),
    supabase.from("mixtape_reactions").select("position, user_id, emoji").eq("mixtape_id", id),
  ]);
  const list = recipients ?? [];
  const mine = list.find((r) => r.recipient_id === user.id) ?? null;
  // Opening it marks it as played.
  if (mine && !mine.seen_at) {
    await supabase.from("mixtape_recipients").update({ seen_at: new Date().toISOString() }).eq("mixtape_id", id).eq("recipient_id", user.id);
  }
  const authors = await loadAuthors(user.id, [tape.creator_id, ...list.map((r) => r.recipient_id)]);
  return {
    tape,
    tracks: tracks ?? [],
    recipients: list,
    reactions: reactions ?? [],
    isCreator: tape.creator_id === user.id,
    mine,
    authors: toAuthors(authors),
  };
}

/** Who you can send to: your matches and your accepted connections (connections first). */
export async function getSendable({ supabase, user }: Ctx): Promise<Sendable[]> {
  return loadSendablePeople(supabase, user.id);
}
