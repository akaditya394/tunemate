"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/Art";
import { Frame } from "@/components/Frame";
import { Weave } from "@/components/Weave";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { Score } from "@/components/Score";
import { SectionHead } from "@/components/SectionHead";
import { discoveryInterested, discoverySkip } from "@/app/actions/discovery";
import type { Discovery } from "@tunemate/core/api/people";

type Pick = Discovery;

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
    <section aria-labelledby="discoveries-heading" className="pt-20">
      <SectionHead id="discoveries-heading" title="New today" caption={left ? `${left} to go. New picks tomorrow.` : "All done. New picks tomorrow."} />
      {error && <p className="note-err mt-4">{error}</p>}
      <ul className="shelf mt-6 pb-2">
        {picks.map((p) => {
          const s = state[p.userId];
          const top = p.details.highlight ?? p.details.reasons?.[0] ?? p.details.explanation;
          const pics = art(p).slice(0, 3);
          return (
            <li key={p.userId} className={`w-[84vw] max-w-[380px] md:w-[380px] ${s === "skipped" ? "opacity-60" : ""}`}>
              <article className={`stock group flex h-full flex-col overflow-hidden p-5 pt-[60px] pair-${pairOf(p.userId)}`}>
                <span className="absolute inset-x-0 top-0 block h-10">
                  <Weave seed={p.userId} cols={36} rows={3} />
                </span>
                <div className="flex items-center gap-3">
                  <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className="h-14 w-14 text-[20px]" />
                  <h3 className="min-w-0 flex-1">
                    <Link href={`/u/${p.userId}`} className="headline block truncate text-[22px] hover:underline hover:underline-offset-4">
                      {p.displayName}
                    </Link>
                    {(p.age || p.city) && <span className="block truncate text-[15px] text-ink-soft">{[p.city, p.age].filter(Boolean).join(", ")}</span>}
                  </h3>
                  <Score score={p.score} className="text-[26px]" />
                </div>
                <p className="mt-4 line-clamp-3 text-[17px] leading-snug">{top}</p>
                {pics.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2" aria-hidden>
                    {pics.map((x) => (
                      <Frame key={x.seed} url={x.url} seed={x.seed} />
                    ))}
                  </div>
                )}
                <div className="mt-auto flex min-h-[62px] items-end gap-2 pt-5">
                  {s === "shown" && (
                    <>
                      <button type="button" disabled={pending} onClick={() => act(p.userId, "interested")} className="btn-primary flex-1">
                        Interested
                      </button>
                      <button type="button" disabled={pending} onClick={() => act(p.userId, "skipped")} className="btn-ghost">
                        Skip
                      </button>
                    </>
                  )}
                  {s === "interested" && <p className="text-[16px] font-bold">Interest sent</p>}
                  {s === "mutual" && (
                    <Link href="/connections" className="btn-primary flex-1">
                      It&apos;s mutual. Say hi
                    </Link>
                  )}
                  {s === "skipped" && <p className="text-[16px]">Skipped</p>}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 max-w-[70ch] text-[15px] text-ink-muted">
        Interest is private until it&apos;s mutual. When you both say yes, chat opens. Skipped people won&apos;t come back for 30 days.
      </p>
    </section>
  );
}
