"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/Art";
import { ScoreRing } from "@/components/ScoreRing";
import { ArtMosaic } from "@/components/ArtMosaic";
import { SectionHead } from "@/components/SectionHead";
import { discoveryInterested, discoverySkip } from "@/app/actions/discovery";
import type { PersonCard } from "@/lib/discovery";

type Pick = PersonCard & { status: "shown" | "interested" | "skipped" };

/** Shared songs first (the actual overlap), then shared artists. */
const art = (p: Pick) => [
  ...(p.details.sharedTracks ?? []).map((t) => ({ url: t.art, seed: t.name + t.artist })),
  ...(p.details.sharedArtists ?? []).map((a) => ({ url: a.imageUrl, seed: a.name })),
].filter((a) => a.url);

export function Discoveries({ picks }: { picks: Pick[] }) {
  const [state, setState] = useState<Record<string, Pick["status"] | "mutual">>(() => Object.fromEntries(picks.map((p) => [p.userId, p.status])));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const left = picks.filter((p) => state[p.userId] === "shown").length;

  const act = (id: string, kind: "interested" | "skipped") =>
    start(async () => {
      setError(null);
      const r = kind === "interested" ? await discoveryInterested(id) : await discoverySkip(id);
      if (!r.ok) return setError(r.error);
      setState((s) => ({ ...s, [id]: kind === "interested" && r.status === "accepted" ? "mutual" : kind }));
    });

  return (
    <section aria-labelledby="discoveries-heading">
      <SectionHead no="02" id="discoveries-heading" title="Today&apos;s discoveries" caption={left ? `${left} to go · new picks tomorrow` : "all done · new picks tomorrow"} />
      {error && <p className="note-err mt-3">{error}</p>}
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {picks.map((p) => {
          const s = state[p.userId];
          const top = p.details.highlight ?? p.details.reasons?.[0] ?? p.details.explanation;
          return (
            <li key={p.userId} className={`sheet glass-raised group flex min-w-0 flex-col overflow-hidden transition hover:-translate-y-0.5 ${s === "skipped" ? "opacity-50" : ""}`}>
              {art(p).length > 0 && (
                <div className="relative">
                  <ArtMosaic variant="strip" items={art(p)} className="h-16 opacity-90 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="absolute bottom-1.5 left-2 rounded-[2px] bg-black/60 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                    You both play
                  </span>
                </div>
              )}
              <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center gap-3">
                <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className="h-12 w-12 shrink-0 text-base" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.displayName}</p>
                  <p className="truncate font-mono text-[11px] text-ink-muted">{[p.age, p.city].filter(Boolean).join(" · ") || " "}</p>
                </div>
                <ScoreRing score={p.score} size={52} />
              </div>
              <p className="mt-3 line-clamp-2 flex-1 font-serif text-[15px] italic leading-snug text-ink-soft">{top}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {s === "shown" && (
                  <>
                    <button type="button" disabled={pending} onClick={() => act(p.userId, "interested")} className="btn-primary btn-sm active:animate-pop">
                      Interested
                    </button>
                    <button type="button" disabled={pending} onClick={() => act(p.userId, "skipped")} className="btn-ghost btn-sm">
                      Skip
                    </button>
                  </>
                )}
                {s === "interested" && <span className="font-hand text-lg font-bold text-riso-blue">interest sent ✓</span>}
                {s === "mutual" && (
                  <Link href="/connections" className="btn-ink btn-sm">
                    It&apos;s mutual! Say hi →
                  </Link>
                )}
                {s === "skipped" && <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">skipped</span>}
                <Link href={`/u/${p.userId}`} className="ml-auto font-mono text-[11px] uppercase tracking-wider underline decoration-riso-red decoration-2 underline-offset-4">
                  View profile
                </Link>
              </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12px] text-ink-muted">
        Interest is private until it&apos;s mutual. When you both say yes, chat opens. Skipped people won&apos;t come back for 30 days.
      </p>
    </section>
  );
}
