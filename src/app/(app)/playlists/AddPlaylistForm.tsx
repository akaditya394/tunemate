"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addPlaylists, type AddPlaylistsState } from "@/app/actions/playlists";
import { SubmitButton } from "@/components/SubmitButton";

export function AddPlaylistForm({ spotifyLinked, spotifyConfigured }: { spotifyLinked: boolean; spotifyConfigured: boolean }) {
  const sources = ["YouTube Music", "YouTube", spotifyConfigured && "Spotify"].filter(Boolean) as string[];
  // Services we can't read from directly: people move those playlists to YouTube Music first.
  const movable = spotifyConfigured ? "Apple Music" : "Spotify or Apple Music";
  const [state, action] = useActionState<AddPlaylistsState | null, FormData>(addPlaylists, null);
  // Controlled, so a failed add keeps what was pasted (React clears uncontrolled fields after every submit).
  const [links, setLinks] = useState("");
  const transferFailed = !!state?.results.some(
    (r) => !r.ok && (/music\.apple\.com/i.test(r.url) || (!spotifyConfigured && /spotify\.com|^spotify:/i.test(r.url))),
  );

  useEffect(() => {
    if (state?.results.length && state.results.every((r) => r.ok)) setLinks("");
  }, [state]);

  return (
    <div className="sheet overflow-hidden">
      <div className="flex items-center justify-between border-b-[1.5px] border-ink bg-riso-yellow px-5 py-2.5">
        <label htmlFor="links" className="headline text-2xl">
          Add to the crate
        </label>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em]">Up to 5 at once</span>
      </div>
      <form action={action} className="space-y-3 p-5">
        <textarea
          id="links"
          name="links"
          value={links}
          onChange={(e) => setLinks(e.target.value)}
          rows={2}
          required
          placeholder={
            spotifyConfigured
              ? "https://music.youtube.com/playlist?list=…\nhttps://open.spotify.com/playlist/…"
              : "https://music.youtube.com/playlist?list=…\nhttps://www.youtube.com/playlist?list=…"
          }
          className="input resize-none font-mono text-[13px]"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-serif text-[15px] italic text-ink-soft">
            Or paste links: {sources.slice(0, -1).join(", ")} or {sources[sources.length - 1]}. One per line.
          </p>
          <SubmitButton pendingText="Digging through tracks…">Add playlists</SubmitButton>
        </div>
      </form>

      {(state?.error || !!state?.results.length) && (
        <div className="space-y-2 px-5 pb-5" aria-live="polite">
          {state?.error && <p className="note-err">{state.error}</p>}
          {state?.results.map((r) => (
            <div key={r.url} className={r.ok ? "note-ok" : "note-err"}>
              <div className="truncate font-mono text-[11px] opacity-70">{r.url}</div>
              {r.ok ? (
                <Link href={`/playlists/${r.playlistId}`} className="font-semibold underline-offset-2 hover:underline">
                  In the crate! View playlist →
                </Link>
              ) : (
                r.message
              )}
            </div>
          ))}
        </div>
      )}

      {(
        <details
          // Re-mount when results change so it opens after a failed Spotify / Apple Music link.
          key={transferFailed ? "open" : "closed"}
          open={transferFailed}
          className={`group border-t-[1.5px] border-dashed border-ink px-5 py-3 ${transferFailed ? "bg-riso-yellow/50" : ""}`}
        >
          <summary className="cursor-pointer list-none text-[13px] text-ink-soft [&::-webkit-details-marker]:hidden">
            <strong className="text-ink">Got a {movable} playlist?</strong> Move it to YouTube Music in about a minute.{" "}
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-riso-red group-open:hidden">Show how ↓</span>
          </summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[13px] text-ink-soft marker:font-mono marker:text-riso-red">
            <li>
              Open a free playlist transfer tool, like{" "}
              <a href="https://www.tunemymusic.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-riso-red underline-offset-2">
                TuneMyMusic
              </a>{" "}
              or{" "}
              <a href="https://soundiiz.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-riso-red underline-offset-2">
                Soundiiz
              </a>
              .
            </li>
            <li>Pick {movable} as the source and your playlist, then YouTube Music as the destination.</li>
            <li>
              In YouTube Music, open the new playlist, set it to <strong className="text-ink">Public</strong> or{" "}
              <strong className="text-ink">Unlisted</strong>, then Share → Copy link and paste it up there.
            </li>
          </ol>
          <p className="mt-2 text-[12px] text-ink-muted">
            Why? TuneMate reads YouTube Music directly. Spotify only lets small apps read playlists for a few hand-picked users, and Apple Music needs a paid developer account.
          </p>
        </details>
      )}

      {spotifyConfigured && (state?.needsSpotifyAuth || !spotifyLinked) && (
        <div className={`flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-dashed border-ink px-5 py-3 ${state?.needsSpotifyAuth ? "bg-riso-yellow/50" : ""}`}>
          <p className="max-w-md text-[13px] text-ink-soft">
            <strong className="text-ink">Spotify tip:</strong> Spotify only shares tracks for playlists you own or
            collaborate on with apps like TuneMate. Connect your account so we can read them.
          </p>
          <a href="/api/spotify/connect" className="btn-ghost btn-sm">
            Connect Spotify
          </a>
        </div>
      )}
    </div>
  );
}
