import Link from "next/link";
import type { MatchDetails } from "@tunemate/core/taste/scoring";
import { Avatar, CoverArt } from "@/components/Art";
import { ScoreRing, scoreLabel } from "@/components/ScoreRing";
import { ConnectButton, type ConnectionState } from "@/components/ConnectButton";
import { ShareMatchButton } from "@/components/ShareMatchButton";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { Icebreakers } from "@/components/Icebreakers";
import { ArtMosaic } from "@/components/ArtMosaic";

/** A match, printed as a gig ticket: the details on the left, the score stamped on the tear-off stub. */
export function MatchCard({
  rank,
  otherId,
  profile,
  details,
  connection,
}: {
  rank: number;
  otherId: string;
  profile: { display_name: string; avatar_url: string | null; city: string | null; bio: string | null };
  details: MatchDetails;
  connection: ConnectionState;
}) {
  const art = [
    ...details.sharedTracks.map((t) => ({ url: t.art, seed: t.name + t.artist })),
    ...details.sharedArtists.map((a) => ({ url: a.imageUrl, seed: a.name })),
  ].filter((a) => a.url);
  return (
    <article className="sheet glass-raised group/card flex overflow-hidden transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[5px_5px_0_rgb(var(--rule))]">
      <div className="min-w-0 flex-1">
        {art.length >= 3 && (
          <ArtMosaic variant="strip" items={art} stagger={false} className="h-14 opacity-85 transition-opacity duration-300 group-hover/card:opacity-100 sm:h-16" />
        )}
        <div className="p-5">
        <div className="flex items-center gap-3">
          <Link href={`/u/${otherId}`} className="shrink-0">
            <Avatar url={profile.avatar_url} name={profile.display_name} seed={otherId} className="h-14 w-14 text-lg" />
          </Link>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
              No. {String(rank).padStart(2, "0")}
              {profile.city ? ` · ${profile.city}` : ""}
            </p>
            <Link href={`/u/${otherId}`} className="headline block truncate text-[30px] hover:text-riso-red">
              {profile.display_name}
            </Link>
          </div>
        </div>

        <blockquote className="relative mt-4 pl-6 font-serif text-[18px] italic leading-snug">
          <span className="absolute -left-0.5 -top-2 font-display text-4xl not-italic text-riso-red" aria-hidden>
            “
          </span>
          {details.explanation}
        </blockquote>

        {details.sharedArtists.length > 0 && (
          <div className="mt-4">
            <h3 className="label">You both play · {details.sharedArtistCount}</h3>
            <ul className="flex flex-wrap gap-1.5">
              {details.sharedArtists.map((a) => (
                <li key={a.name} className="flex items-center gap-2 rounded-full border border-ink bg-paper py-0.5 pl-0.5 pr-3 text-[13px] font-semibold transition-colors duration-200 hover:bg-ink/5 dark:bg-white/[0.04]">
                  <Avatar url={a.imageUrl} name={a.name} seed={a.name} className="h-7 w-7 border text-[9px]" />
                  {a.name}
                </li>
              ))}
            </ul>
          </div>
        )}

        {details.sharedTracks.length > 0 && (
          <div className="mt-4">
            <h3 className="label">Same songs · {details.sharedTrackCount}</h3>
            <ol className="space-y-1">
              {details.sharedTracks.slice(0, 3).map((t, i) => (
                <li key={`${t.name}-${t.artist}`} className="flex items-center gap-2 text-sm">
                  <span className="w-4 font-mono text-[11px] text-ink-muted">{i + 1}.</span>
                  <CoverArt url={t.art} seed={t.name + t.artist} className="h-7 w-7 shrink-0 rounded-[2px] border border-ink" />
                  <span className="truncate">
                    <span className="font-semibold">{t.name}</span> <span className="font-serif italic text-ink-muted">by {t.artist}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {details.sharedGenres.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {details.sharedGenres.map((g) => (
              <span key={g} className="chip">
                #{g.replace(/\s+/g, "")}
              </span>
            ))}
          </div>
        )}

        <ScoreBreakdown details={details} />
        <Icebreakers otherId={otherId} otherName={profile.display_name} variant="card" />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <ShareMatchButton score={details.score} name={profile.display_name} explanation={details.explanation} />
          <div className="flex items-center gap-2">
            <Link href={`/u/${otherId}`} className="btn-ghost btn-sm">
              Profile
            </Link>
            <ConnectButton otherId={otherId} initial={connection} compact />
          </div>
        </div>
        </div>
      </div>

      {/* Tear-off stub */}
      <div className="relative flex w-[104px] shrink-0 flex-col items-center justify-center gap-3 border-l-[1.5px] border-dashed border-ink bg-paper px-2 py-5 sm:w-32 dark:bg-white/[0.015]">
        <span className="absolute -left-[10px] -top-[1.5px] h-[10px] w-[19px] rounded-b-full border-[1.5px] border-t-0 border-ink bg-paper" aria-hidden />
        <span className="absolute -bottom-[1.5px] -left-[10px] h-[10px] w-[19px] rounded-t-full border-[1.5px] border-b-0 border-ink bg-paper" aria-hidden />
        <ScoreRing score={details.score} size={84} />
        <p className="text-center font-serif text-[13px] italic leading-tight text-ink-soft">{scoreLabel(details.score)}</p>
        <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink-muted">Admit two</p>
      </div>
    </article>
  );
}
