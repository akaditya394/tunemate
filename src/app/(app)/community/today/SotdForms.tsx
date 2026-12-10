"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { postSongOfDay, replyWithSong } from "@/app/actions/community";
import type { LibrarySong } from "@tunemate/core/community/shared";
import { TrackPicker } from "@/components/community/TrackPicker";
import { CoverArt } from "@/components/Art";

export function SotdComposer() {
  const router = useRouter();
  const [song, setSong] = useState<LibrarySong[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const picked = song[0];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!picked) return setError("Pick a song first.");
        setError(null);
        start(async () => {
          const r = await postSongOfDay(picked.track_id, note);
          if (!r.ok) return setError(r.error);
          router.refresh();
        });
      }}
      className="sheet grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div>
        <p className="kicker">Your slot is open</p>
        <h2 className="headline mt-1 text-3xl">What&apos;s today sound like?</h2>
        <div className="mt-4">
          <TrackPicker value={song} onChange={setSong} max={1} label="Pick one song" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className={`flex items-center gap-3 rounded-[4px] border-[1.5px] border-dashed border-ink p-3 transition-colors duration-300 ${picked ? "bg-riso-yellow/30" : ""}`}>
          {picked ? (
            <>
              <CoverArt url={picked.art_url} seed={picked.title + picked.artist} className="h-16 w-16 shrink-0 animate-fade-in rounded-[2px] border-[1.5px] border-ink" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{picked.title}</p>
                <p className="truncate font-serif italic text-ink-muted">by {picked.artist}</p>
              </div>
            </>
          ) : (
            <p className="font-serif italic text-ink-muted">Your pick shows up here.</p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="sotd-note">
            Why this one? <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <textarea id="sotd-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={3} placeholder="Rain outside, deadline inside." className="input font-serif text-[16px]" />
          <p className="mt-1 text-right font-mono text-[10px] text-ink-muted">{note.length}/280</p>
        </div>
        {error && <p className="note-err">{error}</p>}
        <button type="submit" disabled={pending || !picked} className="btn-primary mt-auto justify-center">
          {pending ? "Dropping the needle…" : "Share today's song"}
        </button>
      </div>
    </form>
  );
}

/** Reply to someone's song of the day with a song of your own. */
export function SendSongBack({ postId, toName }: { postId: string; toName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [song, setSong] = useState<LibrarySong[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm">
        ↩ Send {toName} a song back
      </button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!song[0]) return setError("Pick a song first.");
        setError(null);
        start(async () => {
          const r = await replyWithSong(postId, song[0].track_id, note);
          if (!r.ok) return setError(r.error);
          setOpen(false);
          router.refresh();
        });
      }}
      className="animate-fade-in space-y-2"
    >
      <TrackPicker value={song} onChange={setSong} max={1} label="If you like that, try…" />
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="A line about why (optional)" className="input text-sm" />
      {error && <p className="note-err">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
        <button type="submit" disabled={pending || !song[0]} className="btn-primary btn-sm">
          {pending ? "Sending…" : "Send it back"}
        </button>
      </div>
    </form>
  );
}
