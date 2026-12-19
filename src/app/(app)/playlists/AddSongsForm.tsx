"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addSongList, type AddSongsState } from "@/app/actions/playlists";
import { SubmitButton } from "@/components/SubmitButton";
import { describeSongList, MAX_SONGS_PER_LIST } from "@tunemate/core/music/song-list";

/** Type favourite songs instead of linking a music account. */
export function AddSongsForm() {
  const [state, action] = useActionState<AddSongsState | null, FormData>(addSongList, null);
  // Controlled, so a failed save keeps what was typed.
  const [title, setTitle] = useState("");
  const [songs, setSongs] = useState("");

  useEffect(() => {
    if (state?.ok) {
      setTitle("");
      setSongs("");
    }
  }, [state]);

  return (
    <div className="sheet overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ink px-5 py-2.5">
        <h2 className="headline text-2xl">Type your songs</h2>
        <span className="text-[13px]">Up to {MAX_SONGS_PER_LIST}</span>
      </div>
      <form action={action} className="space-y-3 p-5">
        <div>
          <label htmlFor="song-list-title" className="text-[13px] font-semibold">
            List name
          </label>
          <input id="song-list-title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="My favourites" className="input mt-1" />
        </div>
        <div>
          <label htmlFor="songs" className="text-[13px] font-semibold">
            Songs, one per line
          </label>
          <textarea id="songs" name="songs" value={songs} onChange={(e) => setSongs(e.target.value)} rows={5} required placeholder={"Song - Artist\nKun Faya Kun - A. R. Rahman\nYellow - Coldplay"} className="input mt-1" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] text-ink-soft">No playlist or account needed. A long list takes up to half a minute.</p>
          <SubmitButton pendingText="Looking up your songs…">Save songs</SubmitButton>
        </div>
        <div aria-live="polite">
          {state && !state.ok && <p className="note-err">{state.error}</p>}
          {state?.ok && (
            <p className="note-ok">
              {describeSongList(state)}{" "}
              <Link href={`/playlists/${state.playlistId}`} className="font-semibold underline-offset-2 hover:underline">
                View list →
              </Link>
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
