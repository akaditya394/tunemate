import Link from "next/link";
import { Avatar } from "@/components/Art";
import { ScoreRing } from "@/components/ScoreRing";
import { ConnectButton, type ConnectionState } from "@/components/ConnectButton";
import type { PersonCard } from "@tunemate/core/api/people";
import { ArtMosaic } from "@/components/ArtMosaic";

/** The single strongest match, given a poster of its own. Only rendered when one qualifies. */
export function TwinCard({ twin, connection }: { twin: PersonCard; connection: ConnectionState }) {
  const d = twin.details;
  return (
    <section aria-labelledby="twin-heading" className="relative overflow-hidden rounded-card border-[1.5px] border-ink bg-riso-red text-paper-light">
      <div className="halftone absolute inset-0 opacity-25" aria-hidden />
      <div className="relative grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em] text-riso-yellow">Meet your musical twin</p>
          <div className="mt-4 flex items-center gap-4">
            <Avatar url={twin.avatarUrl} name={twin.displayName} seed={twin.userId} className="h-20 w-20 shrink-0 text-2xl" />
            <div className="min-w-0">
              <h2 id="twin-heading" className="headline break-words text-[44px] leading-[0.95] text-paper-light sm:text-[60px]">
                {twin.displayName}
              </h2>
              {(twin.age || twin.city) && <p className="font-mono text-[12px] text-paper-dark">{[twin.age, twin.city].filter(Boolean).join(" · ")}</p>}
            </div>
          </div>
          {d.highlight && <p className="mt-4 max-w-xl font-serif text-xl italic leading-snug">{d.highlight}</p>}
          <ArtMosaic
            variant="fan"
            className="mt-4"
            items={[...(d.sharedTracks ?? []).map((t) => ({ url: t.art, seed: t.name + t.artist })), ...(d.sharedArtists ?? []).map((a) => ({ url: a.imageUrl, seed: a.name }))].filter((a) => a.url)}
          />
          {!!d.reasons?.length && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {d.reasons.slice(0, 4).map((r) => (
                <li key={r} className="border-[1.5px] border-ink bg-paper-light px-2 py-0.5 text-[13px] font-semibold text-ink">
                  {r}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <ConnectButton otherId={twin.userId} initial={connection} />
            <Link href={`/u/${twin.userId}`} className="btn-ghost btn-sm border-paper-light text-paper-light hover:bg-paper-light hover:text-ink">
              See why
            </Link>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-full sm:pr-4">
          <div className="rounded-full bg-paper-light p-2 text-ink">
            <ScoreRing score={twin.score} size={132} />
          </div>
          <span className="font-hand text-2xl text-riso-yellow">in tune</span>
        </div>
      </div>
    </section>
  );
}
