"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { searchLibrary } from "@/app/actions/community";
import type { LibrarySong } from "@tunemate/core/community/shared";
import { CoverArt } from "@/components/Art";

/**
 * Pick songs from your own imported playlists. Search runs on the server against the
 * member's library only. `max = 1` turns it into a single-song picker.
 */
export function TrackPicker({
  value,
  onChange,
  max,
  label = "Pick from your playlists",
}: {
  value: LibrarySong[];
  onChange: (songs: LibrarySong[]) => void;
  max: number;
  label?: string;
}) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LibrarySong[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () =>
        start(async () => {
          const r = await searchLibrary(query);
          if (!r.ok) return setError(r.error);
          setError(null);
          setResults(r.songs);
        }),
      query ? 250 : 0,
    );
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  const chosen = new Set(value.map((s) => s.track_id));
  const full = value.length >= max;

  function add(s: LibrarySong) {
    if (chosen.has(s.track_id)) return;
    onChange(max === 1 ? [s] : full ? value : [...value, s]);
  }
  const remove = (id: string) => onChange(value.filter((s) => s.track_id !== id));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {max > 1 && value.length > 0 && (
        <ol className="space-y-1.5">
          {value.map((s, i) => (
            <li key={s.track_id} className="flex animate-fade-in items-center gap-2 rounded-[3px] border-[1.5px] border-ink bg-paper-light p-1.5 pr-2">
              <span className="w-6 text-center font-mono text-[11px] font-bold text-riso-red">{String(i + 1).padStart(2, "0")}</span>
              <CoverArt url={s.art_url} seed={s.title + s.artist} className="h-9 w-9 shrink-0 rounded-[2px] border border-ink" />
              <span className="min-w-0 flex-1 truncate text-sm">
                <span className="font-semibold">{s.title}</span> <span className="font-serif italic text-ink-muted">by {s.artist}</span>
              </span>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 font-mono text-xs text-ink-muted hover:text-ink disabled:opacity-30" aria-label={`Move ${s.title} up`}>
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="px-1 font-mono text-xs text-ink-muted hover:text-ink disabled:opacity-30" aria-label={`Move ${s.title} down`}>
                ↓
              </button>
              <button type="button" onClick={() => remove(s.track_id)} className="px-1 font-mono text-sm text-ink-muted hover:text-riso-red" aria-label={`Remove ${s.title}`}>
                ×
              </button>
            </li>
          ))}
        </ol>
      )}

      <div>
        <label className="label" htmlFor={inputId}>
          {label} {max > 1 && <span className="text-ink">· {value.length}/{max}</span>}
        </label>
        <input
          id={inputId}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a song or artist…"
          className="input"
          autoComplete="off"
        />
      </div>

      {error && <p className="note-err">{error}</p>}
      <div className={`scroll-thin max-h-72 overflow-y-auto rounded-[3px] border-[1.5px] border-ink bg-paper-light transition-opacity duration-200 ${pending ? "opacity-60" : ""}`}>
        {results === null ? (
          <div className="space-y-1 p-2" role="status" aria-label="Loading your songs">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-10 w-full" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <p className="p-4 text-center font-serif text-[15px] italic text-ink-muted">
            {query ? (
              "Nothing in your playlists matches that."
            ) : (
              <>
                Your crate is empty.{" "}
                <Link href="/playlists" className="font-semibold not-italic underline decoration-riso-red decoration-2 underline-offset-4">
                  Add a playlist
                </Link>{" "}
                to pick songs.
              </>
            )}
          </p>
        ) : (
          <ul className="divide-y divide-ink/15">
            {results.map((s) => {
              const picked = chosen.has(s.track_id);
              return (
                <li key={s.track_id}>
                  <button
                    type="button"
                    onClick={() => (picked && max > 1 ? remove(s.track_id) : add(s))}
                    disabled={!picked && full && max > 1}
                    className={`flex w-full items-center gap-2.5 px-2 py-1.5 text-left transition-colors duration-200 hover:bg-riso-yellow/40 disabled:cursor-not-allowed disabled:opacity-40 ${picked ? "bg-riso-yellow/30" : ""}`}
                  >
                    <CoverArt url={s.art_url} seed={s.title + s.artist} className="h-9 w-9 shrink-0 rounded-[2px] border border-ink" />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-semibold">{s.title}</span> <span className="font-serif italic text-ink-muted">by {s.artist}</span>
                    </span>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-mono text-xs ${picked ? "bg-ink text-paper-light" : ""}`} aria-hidden>
                      {picked ? "✓" : "+"}
                    </span>
                    <span className="sr-only">{picked ? "Selected" : "Select"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
