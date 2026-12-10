import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadConnectionMap, connectionState } from "@tunemate/core/connections";
import { isUuid } from "@tunemate/core/validate";
import type { MatchDetails } from "@tunemate/core/taste/scoring";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { Avatar, CoverArt } from "@/components/Art";
import { RecordSleeve } from "@/components/RecordSleeve";
import { ScoreRing, scoreLabel } from "@/components/ScoreRing";
import { ConnectButton } from "@/components/ConnectButton";
import { SafetyMenu } from "@/components/SafetyMenu";
import { ShareMatchButton } from "@/components/ShareMatchButton";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import Link from "next/link";
import { MixtapeCard } from "@/components/community/MixtapeCard";
import { PlayLink } from "@/components/community/SongCard";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { utcDay } from "@tunemate/core/community/shared";
import { ArtMosaic } from "@/components/ArtMosaic";
import { ArtGlow } from "@/components/ArtGlow";
import { SectionHead } from "@/components/SectionHead";

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();
  if (id === user.id) redirect("/profile");

  // RLS decides visibility (blocked / not discoverable and not connected => no row).
  // Explicit columns: email lives only in auth.users and is never exposed.
  const { data: profile } = await supabase.from("profiles").select("id, display_name, avatar_url, bio, city, age").eq("id", id).maybeSingle();
  if (!profile) notFound(); // hidden, blocked or nonexistent all look the same

  const [{ data: match }, { data: playlists }, connections, { data: taste }, { data: shelf }, { data: todaySong }] = await Promise.all([
    supabase.from("matches").select("score, details").eq("user_id", user.id).eq("other_id", id).maybeSingle(),
    supabase
      .from("playlists")
      .select("id, platform, title, cover_url, track_count, created_at")
      .eq("user_id", id)
      .eq("hidden", false)
      .order("created_at", { ascending: false }),
    loadConnectionMap(supabase, user.id),
    // Only after RLS let us see the profile: their public DNA (built from visible playlists only).
    createAdminClient().from("taste_profiles").select("public_profile").eq("user_id", id).maybeSingle(),
    // Mixtapes they chose to keep on their profile (RLS: visible because you can see this profile).
    supabase
      .from("mixtape_recipients")
      .select("mixtape_id, mixtapes(id, title, theme, creator_id, mixtape_tracks(position, art_url, title, artist))")
      .eq("recipient_id", id)
      .eq("saved", true)
      .order("sent_at", { ascending: false })
      .limit(12)
      .returns<
        {
          mixtape_id: string;
          mixtapes: { id: string; title: string; theme: string; creator_id: string; mixtape_tracks: { position: number; art_url: string | null; title: string; artist: string }[] } | null;
        }[]
      >(),
    supabase.from("song_of_day").select("track_id, title, artist, art_url, url, note").eq("user_id", id).eq("day", utcDay()).maybeSingle(),
  ]);
  const tapes = (shelf ?? []).filter((s) => s.mixtapes);
  const tapeAuthors = await loadAuthors(user.id, tapes.map((t) => t.mixtapes!.creator_id));
  const details = match?.details as MatchDetails | undefined;
  const connection = connectionState(connections.get(id), user.id);
  const dna = taste?.public_profile as TasteProfile | undefined;
  const hasDna = dna?.version === 2 && dna.trackCount > 0;
  const favouriteTracks = hasDna ? (dna.repeatTracks.length ? dna.repeatTracks : Object.entries(dna.tracks).map(([key, t]) => ({ key, ...t }))).slice(0, 5) : [];
  const meta = [profile.age ? `${profile.age}` : null, profile.city].filter(Boolean).join(" · ");
  // Their sleeves, from playlists they haven't hidden (the public profile only covers those).
  const shelfArt = hasDna
    ? Object.entries(dna.tracks)
        .filter(([, t]) => t.art)
        .sort((a, b) => (b[1].appearances ?? 1) - (a[1].appearances ?? 1))
        .slice(0, 9)
        .map(([key, t]) => ({ url: t.art, seed: key, alt: `${t.name} by ${t.artist}` }))
    : [];
  const sharedArt = details ? details.sharedTracks.filter((t) => t.art).map((t) => ({ url: t.art, seed: t.name + t.artist })) : [];

  return (
    <div className="space-y-12">
      <section className="relative grid gap-8 overflow-hidden border-b-[1.5px] border-ink pb-8 md:grid-cols-[1fr_auto] md:items-end">
        <ArtGlow url={shelfArt[0]?.url ?? profile.avatar_url} x="90%" y="20%" />
        <div className="relative min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-5">
            <Avatar url={profile.avatar_url} name={profile.display_name} seed={profile.id} className="h-24 w-24 shrink-0 text-2xl" />
            <div className="min-w-0">
              <p className="kicker">Listener profile{meta ? ` · ${meta}` : ""}</p>
              <h1 className="headline mt-1 break-words text-[48px] sm:text-[64px]">{profile.display_name}</h1>
              {hasDna && (
                <p className="mt-1 inline-block -rotate-1 border-[1.5px] border-ink bg-riso-yellow px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider">
                  {dna.personality.emoji} {dna.personality.name}
                </p>
              )}
            </div>
          </div>
          <SafetyMenu otherId={profile.id} otherName={profile.display_name} />
        </div>
        {profile.bio && (
          <p className="mt-5 max-w-xl font-serif text-xl italic leading-snug text-ink-soft">
            <span className="font-display not-italic text-riso-red">“</span>
            {profile.bio}
            <span className="font-display not-italic text-riso-red">”</span>
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <ConnectButton otherId={profile.id} initial={connection} />
        </div>
        </div>
        {shelfArt.length >= 4 && (
          <div className="relative w-full max-w-[260px] justify-self-center md:w-56 lg:w-64">
            <ArtMosaic items={shelfArt} className="rotate-[-1.5deg] rounded-art shadow-art" />
            <p className="mt-2 text-right font-hand text-lg text-riso-blue">from their crate</p>
          </div>
        )}
      </section>

      {details && (
        <section className="sheet overflow-hidden">
          <div className="flex flex-wrap items-center gap-6 p-6">
            <ScoreRing score={details.score} size={116} />
            <div className="min-w-0 flex-1">
              <p className="kicker">{scoreLabel(details.score)}</p>
              <p className="mt-2 font-serif text-2xl italic leading-snug">{details.explanation}</p>
              <div className="mt-3">
                <ShareMatchButton score={details.score} name={profile.display_name} explanation={details.explanation} />
              </div>
            </div>
          </div>
          <div className="border-t-[1.5px] border-ink px-6 pb-5">
            <ScoreBreakdown details={details} open />
          </div>
          {details.sharedArtists.length > 0 && (
            <div className="border-t-[1.5px] border-dashed border-ink px-6 py-5">
              <p className="eyebrow">You both play · {details.sharedArtistCount} artist{details.sharedArtistCount === 1 ? "" : "s"}</p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-4">
                {details.sharedArtists.map((a, i) => (
                  <li key={a.name} className="flex w-16 animate-fade-up flex-col items-center gap-1.5 text-center" style={{ animationDelay: `${i * 45}ms` }}>
                    <Avatar url={a.imageUrl} name={a.name} seed={a.name} className="h-14 w-14 text-sm shadow-lift" />
                    <span className="line-clamp-2 text-[12px] font-semibold leading-tight">{a.name}</span>
                  </li>
                ))}
                {details.sharedArtistCount > details.sharedArtists.length && (
                  <li className="grid h-14 w-14 place-items-center self-start rounded-full border border-dashed border-ink font-mono text-[11px] text-ink-muted">
                    +{details.sharedArtistCount - details.sharedArtists.length}
                  </li>
                )}
              </ul>
            </div>
          )}
          {sharedArt.length >= 3 && (
            <div className="border-t-[1.5px] border-ink">
              <p className="eyebrow px-6 pt-4">The same songs in both your crates</p>
              <ArtMosaic variant="strip" items={sharedArt} className="mt-3 h-20 sm:h-24" />
            </div>
          )}
        </section>
      )}

      {hasDna && (
        <section className="grid gap-8 md:grid-cols-3">
          <div className="min-w-0">
            <SectionHead size="sm" title="Favourite artists" />
            <ol className="mt-3">
              {dna.topArtists.slice(0, 6).map((a, i) => (
                <li key={a.key} className="flex items-center gap-3 border-b border-ink/15 py-1.5">
                  <span className="w-5 font-mono text-[11px] text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate font-semibold">{a.name}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0">
            <SectionHead size="sm" title="Genres" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {dna.topFamilies.slice(0, 6).map((f) => (
                <span key={f.name} className="chip capitalize">
                  {f.name} · {Math.round(f.share * 100)}%
                </span>
              ))}
              {!dna.topFamilies.length && <p className="text-[13px] text-ink-muted">No genre tags yet.</p>}
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["Diversity", dna.dna.diversity],
                  ["Explorer", dna.dna.exploration],
                  ["Nostalgia", dna.dna.nostalgia],
                ] as const
              ).map(([label, v]) => (
                <div key={label} className="border-[1.5px] border-ink bg-paper-light py-2">
                  <dd className="headline text-2xl tabular-nums">{v ?? "—"}</dd>
                  <dt className="font-mono text-[9px] uppercase tracking-wider text-ink-muted">{label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0">
            <SectionHead size="sm" title={dna.repeatTracks.length ? "On repeat" : "In the crate"} />
            <ol className="mt-3 space-y-1.5">
              {favouriteTracks.map((t) => (
                <li key={t.key} className="flex items-center gap-2 text-sm">
                  <CoverArt url={t.art} seed={t.name + t.artist} className="h-10 w-10 shrink-0 rounded-art shadow-lift" />
                  <span className="min-w-0 truncate">
                    <span className="font-semibold">{t.name}</span> <span className="font-serif italic text-ink-muted">by {t.artist}</span>
                  </span>
                </li>
              ))}
            </ol>
            {dna.repeatTracks.length > 0 && <p className="mt-2 text-[12px] text-ink-muted">Songs they put in more than one playlist.</p>}
          </div>
        </section>
      )}

      {todaySong && (
        <section className="flex items-center gap-4 rounded-[4px] border-[1.5px] border-ink bg-riso-yellow p-4 text-vinyl">
          <CoverArt url={todaySong.art_url} seed={todaySong.title + todaySong.artist} className="h-16 w-16 shrink-0 rounded-[2px] border-[1.5px] border-ink" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">☀️ Their song of the day</p>
            <p className="headline truncate text-2xl">{todaySong.title}</p>
            <p className="truncate font-serif italic">
              by {todaySong.artist}
              {todaySong.note ? ` · “${todaySong.note}”` : ""}
            </p>
          </div>
          <PlayLink song={todaySong} />
        </section>
      )}

      <section>
        <SectionHead title="Mixtape shelf" className="mb-5">
          {(match || connection.kind === "connected") && (
            <Link href={`/community/mixtapes/new?to=${id}`} className="btn-ghost btn-sm mb-1">
              📼 Make them a tape
            </Link>
          )}
        </SectionHead>
        {tapes.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tapes.map((t) => {
              const m = t.mixtapes!;
              return (
                <li key={m.id}>
                  <MixtapeCard
                    id={m.id}
                    title={m.title}
                    theme={m.theme}
                    creatorName={m.creator_id === user.id ? "you" : (tapeAuthors.get(m.creator_id) ?? unknownAuthor(m.creator_id)).display_name}
                    trackCount={m.mixtape_tracks.length}
                    covers={[...m.mixtape_tracks].sort((a, b) => a.position - b.position)}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="font-hand text-2xl text-ink-muted">no tapes on the shelf yet.</p>
        )}
      </section>

      <section>
        <SectionHead title="Their crate" className="mb-6" />
        {playlists?.length ? (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {playlists.map((p, i) => (
              <li key={p.id} className="relative">
                {i === 0 && Date.now() - new Date(p.created_at).getTime() < 14 * 86400_000 && (
                  <span className="absolute -top-3 right-[14%] z-10 rotate-3 font-hand text-lg font-bold text-riso-blue">new in!</span>
                )}
                <RecordSleeve href={`/playlists/${p.id}`} id={p.id} title={p.title} coverUrl={p.cover_url} platform={p.platform} trackCount={p.track_count} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-hand text-2xl text-ink-muted">keeping their records private.</p>
        )}
      </section>
    </div>
  );
}
