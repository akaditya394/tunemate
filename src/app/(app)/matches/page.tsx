import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadConnectionMap, connectionState } from "@tunemate/core/connections";
import type { MatchDetails } from "@tunemate/core/taste/scoring";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { utcDay } from "@tunemate/core/community/shared";
import { EmptyState } from "@/components/EmptyState";
import { SectionHead } from "@/components/SectionHead";
import { MatchCard } from "./MatchCard";
import { TwinCard } from "./TwinCard";
import { Discoveries } from "./Discoveries";
import { FrontPage, type DeskItem } from "./FrontPage";
import { getTodaysDiscoveries, getTwin } from "@/lib/discovery";

interface MatchRow {
  other_id: string;
  score: number;
  details: MatchDetails;
  profiles: { id: string; display_name: string; avatar_url: string | null; bio: string | null; city: string | null };
}

const SORTS = [
  { id: "score", label: "Best match" },
  { id: "artists", label: "Most shared artists" },
  { id: "songs", label: "Most shared songs" },
] as const;
type Sort = (typeof SORTS)[number]["id"];

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const { supabase, user } = await requireUser();
  const sortParam = (await searchParams).sort;
  const sort: Sort = SORTS.some((s) => s.id === sortParam) ? (sortParam as Sort) : "score";
  const nowIso = new Date().toISOString();
  const [{ data: me }, { data: taste }, { data: matches }, connections, requests, tapes, turns, issue, songsToday] = await Promise.all([
    supabase.from("profiles").select("discoverable, display_name").eq("id", user.id).single(),
    supabase.from("taste_profiles").select("public_profile, profile").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("matches")
      .select("other_id, score, details, profiles!matches_other_id_fkey!inner(id, display_name, avatar_url, bio, city)")
      .eq("user_id", user.id)
      .order("score", { ascending: false })
      .limit(50)
      .returns<MatchRow[]>(),
    loadConnectionMap(supabase, user.id),
    // "On your desk": things actually waiting for this member.
    supabase.from("connections").select("id", { count: "exact", head: true }).eq("addressee_id", user.id).eq("status", "pending"),
    supabase.from("mixtape_recipients").select("mixtape_id", { count: "exact", head: true }).eq("recipient_id", user.id).is("seen_at", null),
    supabase.from("corpse_games").select("id", { count: "exact", head: true }).eq("current_user_id", user.id).eq("status", "active").gt("turn_deadline", nowIso),
    supabase.from("weekly_issues").select("issue_no").not("issue_no", "is", null).order("week_start", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("song_of_day").select("id", { count: "exact", head: true }).eq("day", utcDay()),
  ]);

  const hasTracks = ((taste?.public_profile as { trackCount?: number } | null)?.trackCount ?? 0) > 0;
  const active = Boolean(me?.discoverable && hasTracks && matches?.length);
  const twin = active ? await getTwin(supabase, user.id) : null;
  const discoveries = active ? await getTodaysDiscoveries(supabase, user.id, { exclude: twin ? [twin.userId] : [] }).catch(() => []) : [];

  // The member's own sleeves for the masthead collage: songs they keep coming back to first.
  const profile = taste?.profile as TasteProfile | undefined;
  const art = profile?.tracks
    ? Object.entries(profile.tracks)
        .filter(([, t]) => t.art)
        .sort((a, b) => (b[1].appearances ?? 1) - (a[1].appearances ?? 1))
        .slice(0, 9)
        .map(([key, t]) => ({ url: t.art, seed: key, alt: `${t.name} by ${t.artist}` }))
    : [];

  const desk: DeskItem[] = [];
  if (requests.count) desk.push({ href: "/connections", count: requests.count, label: requests.count === 1 ? "Request" : "Requests", note: "Someone wants to talk music.", tone: "red" });
  if (turns.count) desk.push({ href: "/community/corpse", count: turns.count, label: "Your turn", note: "An exquisite corpse is waiting on your song.", tone: "yellow" });
  if (tapes.count) desk.push({ href: "/community/mixtapes", count: tapes.count, label: tapes.count === 1 ? "New tape" : "New tapes", note: "Unplayed in your mailbox.", tone: "blue" });
  if (issue.data?.issue_no) desk.push({ href: "/community/weekly", count: `No.${String(issue.data.issue_no).padStart(2, "0")}`, label: "Weekly", note: "The latest issue is out.", tone: "glass" });
  if (songsToday.count) desk.push({ href: "/community/today", count: songsToday.count, label: "Songs today", note: "Shared for the song of the day.", tone: "glass" });

  const ranked = [...(matches ?? [])].sort((a, b) =>
    sort === "artists"
      ? b.details.sharedArtistCount - a.details.sharedArtistCount || b.score - a.score
      : sort === "songs"
        ? b.details.sharedTrackCount - a.details.sharedTrackCount || b.score - a.score
        : b.score - a.score,
  );
  // Rank stays the taste rank whatever the order on screen.
  const rankOf = new Map((matches ?? []).map((m, i) => [m.other_id, i + 1]));

  return (
    <div className="space-y-12">
      <FrontPage name={me?.display_name?.split(" ")[0] ?? ""} art={art} personality={profile?.version === 2 ? `${profile.personality.emoji} ${profile.personality.name}` : null} desk={desk.slice(0, 4)} />

      {!me?.discoverable ? (
        <EmptyState
          title="You're off the radio"
          body="Turn on discoverability in your profile to see and appear in matches. It works both ways."
          href="/profile"
          cta="Open privacy settings"
          scribble="stealth mode"
        />
      ) : !hasTracks ? (
        <EmptyState
          title="Your crate is empty"
          body="Add one playlist and we'll start comparing your taste with everyone else's."
          href="/playlists"
          cta="Add a playlist"
        />
      ) : !matches?.length ? (
        <EmptyState
          title="First one here"
          body="You're early to the party. As friends join and add playlists, they'll line up here. Send them the link!"
          scribble="soundcheck…"
        />
      ) : (
        <>
          {twin && <TwinCard twin={twin} connection={connectionState(connections.get(twin.userId), user.id)} />}
          {discoveries.length > 0 && <Discoveries picks={discoveries} />}
          <section aria-labelledby="ranked-heading" className="space-y-5">
            <SectionHead no={discoveries.length ? "03" : "02"} id="ranked-heading" title="Everyone, ranked" caption={`${matches.length} listener${matches.length === 1 ? "" : "s"} · scores update when anyone changes a playlist`} />
            <nav aria-label="Sort matches" className="flex flex-wrap gap-1.5">
              {SORTS.map((s) => (
                <Link
                  key={s.id}
                  href={s.id === "score" ? "/matches" : `/matches?sort=${s.id}`}
                  scroll={false}
                  aria-current={sort === s.id ? "true" : undefined}
                  className={`chip px-3 py-1 font-semibold transition-colors duration-200 ${sort === s.id ? "!border-ink bg-ink text-paper-light" : "hover:bg-ink/5"}`}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
            <ul className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {ranked.map((m, i) => (
                <li key={m.other_id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <MatchCard
                    rank={rankOf.get(m.other_id) ?? i + 1}
                    otherId={m.other_id}
                    profile={m.profiles}
                    details={m.details}
                    connection={connectionState(connections.get(m.other_id), user.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {matches?.length ? (
        <p className="text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          <Link href="/taste" className="text-ink underline decoration-riso-red decoration-2 underline-offset-4">
            Read your liner notes
          </Link>
        </p>
      ) : null}
    </div>
  );
}
