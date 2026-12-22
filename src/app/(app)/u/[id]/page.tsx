import { TUNEMATE_SCORE_NOTE } from "@tunemate/core/taste/summary";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getMember } from "@/server/services/people";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { isUuid } from "@tunemate/core/validate";
import { ConnectButton } from "@/components/ConnectButton";
import { Bar, DialStrip } from "@/components/DialStrip";
import { dedupe } from "@/components/ArtMosaic";
import { Avatar } from "@/components/Art";
import { Wall } from "@/components/Wall";
import { Weave } from "@/components/Weave";
import { Shelf } from "@/components/Shelf";
import { Frame } from "@/components/Frame";
import { MixtapeCard } from "@/components/community/MixtapeCard";
import { PlayLink, SongRow } from "@/components/community/SongCard";
import { PlaylistCard } from "@/components/PlaylistCard";
import { SafetyMenu } from "@/components/SafetyMenu";
import { Score, scoreLabel } from "@/components/Score";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { SectionHead } from "@/components/SectionHead";
import { ShareMatchButton } from "@/components/ShareMatchButton";

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireUser();
  if (id === ctx.user.id) redirect("/profile");
  const member = await getMember(ctx, id);
  if (!member) notFound(); // hidden, blocked or nonexistent all look the same
  const { profile, connection, dna, todaySong, tapes, playlists } = member;
  const details = member.match?.details;
  const shelf = dedupe([...(details?.sharedTracks ?? []).map((t) => ({ url: t.art, seed: t.name + t.artist })), ...(dna?.shelfArt ?? [])]).filter((x) => x.url);
  const songs = (details?.sharedTracks ?? []).map((t) => ({ title: t.name, artist: t.artist, art_url: t.art, url: null }));

  return (
    <div className="space-y-16">
      <header className={`stock bleed top pb-10 md:pb-14 pair-${pairOf(profile.id)}`}>
        <Wall art={[shelf[0]?.url, shelf[1]?.url]} seed={profile.id} />
        <div className="flex flex-wrap items-end gap-x-9 gap-y-6">
          <Avatar url={profile.avatar_url} name={profile.display_name} seed={profile.id} className="h-32 w-32 text-[52px] sm:h-52 sm:w-52 sm:text-[84px]" />
          <div className="min-w-0 flex-1 basis-[320px]">
            <p className="text-[17px] text-ink-soft">{[profile.city, profile.age].filter(Boolean).join(", ") || "Listener"}</p>
            <h1 className="display mt-1 break-words text-[58px] sm:text-[105px]">{profile.display_name}</h1>
            {dna && <p className="mt-2 text-[19px] font-bold">{dna.personality.name}</p>}
            {profile.bio && <p className="mt-3 max-w-[56ch] text-[17px] leading-snug text-ink-soft sm:text-[19px]">{profile.bio}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <ConnectButton otherId={profile.id} initial={connection} />
              {member.canSendTape && (
                <Link href={`/community/mixtapes/new?to=${id}`} className="btn-ghost">
                  Make them a mixtape
                </Link>
              )}
              {details && <ShareMatchButton score={details.score} name={profile.display_name} explanation={details.explanation} />}
              <SafetyMenu otherId={profile.id} otherName={profile.display_name} />
            </div>
          </div>
        </div>
      </header>

      {details && (
        <section className="grid items-start gap-x-14 gap-y-8 md:grid-cols-2">
          <div className="min-w-0">
            <Score score={details.score} className="text-[72px] sm:text-[104px]" />
            <h2 className="headline mt-3 text-[24px]">{scoreLabel(details.score)}</h2>
            <p className="mt-2 max-w-[44ch] text-[18px] leading-snug text-ink-soft">{details.explanation}</p>
            {details.sharedArtists.length > 0 && (
              <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed">
                <span className="font-bold">
                  You both play {details.sharedArtistCount} artist{details.sharedArtistCount === 1 ? "" : "s"}:
                </span>{" "}
                <span className="text-ink-soft">
                  {details.sharedArtists.map((a) => a.name).join(", ")}
                  {details.sharedArtistCount > details.sharedArtists.length && ` and ${details.sharedArtistCount - details.sharedArtists.length} more`}
                </span>
              </p>
            )}
            {songs.length > 0 && (
              <div className="mt-8">
                <SectionHead size="sm" title="You both have" caption={details.sharedTrackCount > songs.length ? `${songs.length} of ${details.sharedTrackCount} songs in common, rarest first` : undefined} />
                <ul className="mt-3" data-queue>
                  {songs.map((t, i) => (
                    <li key={i}>
                      <SongRow song={t} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <ScoreBreakdown details={details} open />
            <p className="mt-3 text-[15px] text-ink-muted">{TUNEMATE_SCORE_NOTE}</p>
          </div>
        </section>
      )}

      {todaySong && (
        <section className="stock flex flex-wrap items-center gap-x-8 gap-y-5 overflow-hidden p-5 pt-16 sm:p-8 sm:pt-[72px]">
          <span className="absolute inset-x-0 top-0 block h-10">
            <Weave seed={todaySong.title} cols={60} rows={2} />
          </span>
          <Frame url={todaySong.art_url} seed={todaySong.title + todaySong.artist} label={todaySong.title} play={{ title: todaySong.title, artist: todaySong.artist, url: todaySong.url }} className="group w-32 sm:w-48" />
          <div className="min-w-0 flex-1 basis-[240px]">
            <h2 className="text-[16px] text-ink-soft">Their song of the day</h2>
            <p className="display mt-1 line-clamp-3 break-words text-[41px] sm:text-[58px]">{todaySong.title}</p>
            <p className="mt-1 text-[18px] text-ink-soft">{todaySong.artist}</p>
            {todaySong.note && <p className="mt-3 max-w-[50ch] text-[18px] leading-snug">“{todaySong.note}”</p>}
          </div>
          <PlayLink song={todaySong} big />
        </section>
      )}

      {dna && (
        <>
          {dna.favouriteTracks.length > 0 && (
            <Shelf id="favourites" title={dna.favouritesAreRepeats ? "On repeat" : "From their playlists"} caption={dna.favouritesAreRepeats ? "Songs they put in more than one playlist" : undefined}>
              {dna.favouriteTracks.map((t) => (
                <li key={t.key} className="group w-[42vw] max-w-[200px] md:w-[200px]">
                  <Frame url={t.art} seed={t.name + t.artist} label={t.name} play={{ title: t.name, artist: t.artist }} className="w-full" />
                  <p className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-snug">{t.name}</p>
                  <p className="truncate text-[15px] text-ink-muted">{t.artist}</p>
                </li>
              ))}
            </Shelf>
          )}
          <section className="grid gap-x-14 gap-y-12 md:grid-cols-3">
            <div className="min-w-0">
              <SectionHead title="Artists" />
              <ol className="mt-4 space-y-2.5">
                {dna.topArtists.map((a, i) => (
                  <li key={a.key} className="flex gap-4 text-[18px] font-semibold leading-snug">
                    <span className="w-4 shrink-0 text-right font-normal tabular-nums text-ink-muted">{i + 1}</span>
                    <span className="min-w-0 break-words">{a.name}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="min-w-0">
              <SectionHead title="Genres" />
              <ul className="mt-4 space-y-3.5">
                {dna.topFamilies.map((f, i) => (
                  <li key={f.name}>
                    <p className="flex items-baseline justify-between gap-3 text-[17px]">
                      <span className="font-semibold first-letter:uppercase">{f.name}</span>
                      <span className="tabular-nums text-ink-muted">{Math.round(f.share * 100)}%</span>
                    </p>
                    <Bar value={f.share * 100} delay={i * 50} className="mt-2" />
                  </li>
                ))}
              </ul>
              {!dna.topFamilies.length && <p className="mt-2 text-ink-muted">No genre tags yet.</p>}
            </div>
            <div className="min-w-0">
              <SectionHead title="How they listen" />
              <div className="mt-4 space-y-6">
                <DialStrip label="Diversity" value={dna.scores.diversity} />
                <DialStrip label="Exploration" value={dna.scores.exploration} delay={60} />
                <DialStrip label="Nostalgia" value={dna.scores.nostalgia} delay={120} />
              </div>
            </div>
          </section>
        </>
      )}

      <section aria-labelledby="kept">
        {tapes.length ? (
          <>
            <SectionHead id="kept" title="Mixtapes they kept" />
            <ul className="mt-6 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tapes.map((m) => (
                <li key={m.id}>
                  <MixtapeCard id={m.id} title={m.title} theme={m.theme} creatorName={m.creatorName} trackCount={m.trackCount} covers={m.covers} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <SectionHead id="kept" title="Mixtapes they kept" caption="None on show yet." />
        )}
      </section>

      {playlists.length ? (
        <Shelf id="their-playlists" title="Their playlists" queue={false}>
          {playlists.map((p) => (
            <li key={p.id} className="w-[44vw] max-w-[220px] md:w-[220px]">
              <PlaylistCard href={`/playlists/${p.id}`} id={p.id} title={p.title} coverUrl={p.cover_url} platform={p.platform} trackCount={p.track_count} />
            </li>
          ))}
        </Shelf>
      ) : (
        <SectionHead title="Their playlists" caption="They keep their playlists private." />
      )}
    </div>
  );
}
