"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitChallenge } from "@/app/actions/community";
import { CHALLENGE_SONGS, type LibrarySong } from "@tunemate/core/community/shared";
import { TrackPicker } from "@/components/community/TrackPicker";
import { CoverArt } from "@/components/Art";

export function ChallengeEntryForm({ challengeId }: { challengeId: string }) {
  const router = useRouter();
  const [songs, setSongs] = useState<LibrarySong[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const remaining = CHALLENGE_SONGS - songs.length;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (remaining) return setError(`Pick ${remaining} more song${remaining === 1 ? "" : "s"}.`);
        setError(null);
        start(async () => {
          const r = await submitChallenge(
            challengeId,
            songs.map((s) => ({ trackId: s.track_id, note: notes[s.track_id] })),
          );
          if (!r.ok) return setError(r.error);
          router.refresh();
        });
      }}
      className="sheet grid gap-6 p-5 lg:grid-cols-2"
    >
      <div>
        <h2 className="headline text-3xl">Your five</h2>
        <p className="mb-4 font-serif text-[15px] italic text-ink-muted">In order. Number one is your strongest answer.</p>
        <TrackPicker value={songs} onChange={setSongs} max={CHALLENGE_SONGS} label="Pick from your playlists" />
      </div>
      <div className="flex flex-col gap-3">
        <p className="label mb-0">Why each one? (optional)</p>
        {songs.length === 0 && <p className="font-serif italic text-ink-muted">Pick songs and a note field appears for each.</p>}
        <ol className="space-y-2.5">
          {songs.map((s, i) => (
            <li key={s.track_id} className="flex animate-fade-in gap-2.5">
              <span className="mt-2 w-5 font-mono text-[11px] font-bold text-riso-red">{i + 1}.</span>
              <CoverArt url={s.art_url} seed={s.title + s.artist} className="mt-0.5 h-9 w-9 shrink-0 rounded-[2px] border border-ink" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{s.title}</p>
                <input
                  value={notes[s.track_id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [s.track_id]: e.target.value }))}
                  maxLength={140}
                  placeholder="One line about it"
                  aria-label={`Note for ${s.title}`}
                  className="input mt-1 py-1.5 text-sm"
                />
              </div>
            </li>
          ))}
        </ol>
        {error && <p className="note-err">{error}</p>}
        <button type="submit" disabled={pending || remaining > 0} className="btn-primary mt-auto justify-center">
          {pending ? "Submitting…" : remaining ? `${remaining} to go` : "Submit my five"}
        </button>
      </div>
    </form>
  );
}
