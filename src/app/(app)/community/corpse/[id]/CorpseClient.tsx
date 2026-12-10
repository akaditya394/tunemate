"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { claimCorpseTurn, playCorpseTurn } from "@/app/actions/corpse";
import { CONNECTIONS, EXPLANATION_MAX, type ConnectionType } from "@tunemate/core/corpse/shared";
import type { LibrarySong } from "@tunemate/core/community/shared";
import { TrackPicker } from "@/components/community/TrackPicker";

export function TurnForm({
  gameId,
  position,
  prevTitle,
  possible,
  last,
}: {
  gameId: string;
  position: number;
  prevTitle: string;
  possible: Record<ConnectionType, boolean>;
  last: boolean;
}) {
  const router = useRouter();
  const [song, setSong] = useState<LibrarySong[]>([]);
  const [connection, setConnection] = useState<ConnectionType | null>(CONNECTIONS.find((c) => possible[c.id])?.id ?? null);
  const [why, setWhy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!song.length) return setError("Pick your song.");
    if (!connection) return setError("Say how your song connects.");
    if (why.trim().length < 3) return setError("Add a few words on how they connect.");
    setError(null);
    start(async () => {
      const r = await playCorpseTurn({ gameId, position, trackId: song[0].track_id, connection, explanation: why });
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="sheet space-y-5 p-5">
      <div>
        <p className="label">1 · Your song</p>
        <TrackPicker value={song} onChange={setSong} max={1} label="Pick from your playlists" />
      </div>
      <fieldset>
        <legend className="label">2 · How it connects to &ldquo;{prevTitle}&rdquo;</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {CONNECTIONS.map((c) => (
            <label
              key={c.id}
              className={`flex cursor-pointer items-center gap-2 rounded-[4px] border-[1.5px] border-ink px-3 py-2 text-[13px] font-semibold transition duration-200 ${
                !possible[c.id] ? "cursor-not-allowed opacity-40" : connection === c.id ? "bg-riso-blue text-cream" : "bg-paper hover:-translate-y-px"
              }`}
              title={possible[c.id] ? undefined : "We don't have this information for the previous song"}
            >
              <input type="radio" name="connection" value={c.id} checked={connection === c.id} disabled={!possible[c.id]} onChange={() => setConnection(c.id)} className="accent-ink" />
              {c.label}
            </label>
          ))}
        </div>
        <p className="mt-1.5 font-serif text-[13px] italic text-ink-muted">We check it against the music data, so the link has to be real.</p>
      </fieldset>
      <div>
        <label className="label" htmlFor="why">
          3 · Say why, in a line
        </label>
        <input id="why" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={EXPLANATION_MAX} placeholder="e.g. Same 80s synth shimmer, slower heart" className="input font-hand text-xl" />
        <p className="mt-1 text-right font-mono text-[10px] text-ink-muted">
          {why.length}/{EXPLANATION_MAX}
        </p>
      </div>
      {error && (
        <p role="alert" className="note-err">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full justify-center py-3 text-sm">
        {pending ? "Folding it in…" : last ? "Add the last song and reveal →" : `Add song #${position + 1} and pass it on →`}
      </button>
    </form>
  );
}

export function ClaimTurnButton({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col items-end gap-2">
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await claimCorpseTurn(gameId);
            if (!r.ok) return setError(r.error);
            router.refresh();
          })
        }
        className="btn-primary"
      >
        {pending ? "Taking it…" : "Take the turn →"}
      </button>
      {error && (
        <p role="alert" className="note-err">
          {error}
        </p>
      )}
    </div>
  );
}

/** Shares the reveal as an image (phone share sheet), or downloads it; also copies the link. */
export function ShareCorpseButton({ gameId, theme }: { gameId: string; theme: string | null }) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "copied" | "error">("idle");
  const text = theme ? `Our exquisite corpse playlist: “${theme}” 🎧` : "Our exquisite corpse playlist 🎧";

  async function share() {
    setState("busy");
    try {
      const res = await fetch(`/api/corpse/${gameId}/card`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], "exquisite-corpse.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text });
          return setState("idle");
        } catch (e) {
          if ((e as Error).name === "AbortError") return setState("idle");
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setState("saved");
      setTimeout(() => setState("idle"), 2200);
    } catch {
      setState("error");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("error");
    }
  }

  return (
    <>
      <button type="button" onClick={share} disabled={state === "busy"} className="btn-ink btn-sm">
        {state === "busy" ? "Printing the card…" : state === "saved" ? "Saved!" : "Share the card"}
      </button>
      <button type="button" onClick={copy} className="btn-ghost btn-sm">
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      {state === "error" && <span className="text-[13px] text-riso-red">Couldn&apos;t do that. Try again.</span>}
    </>
  );
}
