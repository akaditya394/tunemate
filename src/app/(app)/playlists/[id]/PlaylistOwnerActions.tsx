"use client";

import { useState, useTransition } from "react";
import { refreshPlaylist, removePlaylist, setPlaylistHidden } from "@/app/actions/playlists";
import { setIncludeInAnalysis } from "@/app/actions/music";

export function PlaylistOwnerActions({
  playlistId,
  hidden,
  included,
  canRefresh,
}: {
  playlistId: string;
  hidden: boolean;
  included: boolean;
  canRefresh: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  /** Runs an action; shows its plain-language error, or `success` when given. */
  const run = (fn: () => Promise<{ ok: boolean; error?: string } | void>, success?: string) =>
    start(async () => {
      setError(null);
      setDone(null);
      try {
        const r = await fn();
        if (r && !r.ok) setError(r.error ?? "Something went wrong. Try again.");
        else if (success) setDone(success);
      } catch (e) {
        // redirect() from removePlaylist surfaces as a thrown NEXT_REDIRECT, which Next handles.
        if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) setError("Something went wrong. Try again.");
        else throw e;
      }
    });

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={() => run(() => setPlaylistHidden(playlistId, !hidden))} className="btn-ghost btn-sm">
          {hidden ? "Show on my profile" : "Hide from others"}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={included}
          disabled={pending}
          onClick={() =>
            run(() => setIncludeInAnalysis(playlistId, !included))
          }
          className="btn-ghost btn-sm"
        >
          <span aria-hidden className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-ink ${included ? "bg-riso-green" : "bg-paper"}`} />
          Count in my DNA
        </button>
        {canRefresh && (
          <button type="button" disabled={pending} onClick={() => run(() => refreshPlaylist(playlistId), "Tracks refreshed. Your DNA and matches are up to date.")} className="btn-ghost btn-sm">
            ↻ Refresh tracks
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm("Remove this playlist? Your taste profile and matches will update.")) run(() => removePlaylist(playlistId));
          }}
          className="btn-danger btn-sm"
        >
          Remove
        </button>
        {pending && <span className="font-hand text-lg text-riso-blue">re-tuning your matches…</span>}
      </div>
      {!included && (
        <p className="text-[13px] text-ink-muted">
          Not analysed: this playlist stays in your crate but doesn&apos;t shape your DNA or your matches. Handy for party mixes or someone else&apos;s music.
        </p>
      )}
      {included && hidden && (
        <p className="text-[13px] text-ink-muted">
          Hidden playlists aren&apos;t shown to others and don&apos;t count toward matches. They still shape your own DNA.
        </p>
      )}
      {error && <p className="note-err">{error}</p>}
      {done && (
        <p className="note-ok" aria-live="polite">
          {done}
        </p>
      )}
    </div>
  );
}
