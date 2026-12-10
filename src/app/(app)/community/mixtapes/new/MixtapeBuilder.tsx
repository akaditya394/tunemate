"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMixtape } from "@/app/actions/community";
import { MIXTAPE_MAX, MIXTAPE_MIN, MIXTAPE_THEMES, type LibrarySong, type MixtapeTheme } from "@tunemate/core/community/shared";
import { TrackPicker } from "@/components/community/TrackPicker";
import { Avatar } from "@/components/Art";

export interface Recipient {
  id: string;
  display_name: string;
  avatar_url: string | null;
  score: number | null;
  connected: boolean;
}

export function MixtapeBuilder({ recipients, preselect }: { recipients: Recipient[]; preselect: string | null }) {
  const router = useRouter();
  const [theme, setTheme] = useState<MixtapeTheme>(MIXTAPE_THEMES[0].id);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [songs, setSongs] = useState<LibrarySong[]>([]);
  const [to, setTo] = useState<string[]>(preselect ? [preselect] : []);
  const [error, setError] = useState<string | null>(null);
  // Set by a send with something missing: the live hint below then turns red rather than freezing a copy as an error.
  const [tried, setTried] = useState(false);
  const [pending, start] = useTransition();

  const toggle = (id: string) => setTo((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : xs.length >= 10 ? xs : [...xs, id]));
  const missing = [
    !title.trim() && "a title",
    songs.length < MIXTAPE_MIN && `${MIXTAPE_MIN - songs.length} more song${MIXTAPE_MIN - songs.length === 1 ? "" : "s"}`,
    !to.length && "someone to send it to",
  ].filter(Boolean);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length) return setTried(true);
    setError(null);
    start(async () => {
      const r = await createMixtape({ title, description, theme, trackIds: songs.map((s) => s.track_id), recipientIds: to });
      if (!r.ok) return setError(r.error);
      router.push(`/community/mixtapes/${r.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-5">
        <fieldset className="sheet p-5">
          <legend className="sr-only">Theme</legend>
          <p className="label">1 · Pick a theme</p>
          <div className="grid grid-cols-2 gap-2">
            {MIXTAPE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                aria-pressed={theme === t.id}
                className={`rounded-[4px] border-[1.5px] border-ink px-2.5 py-2 text-left text-[13px] font-semibold leading-tight transition duration-200 ease-out hover:-translate-y-px ${
                  theme === t.id ? `${t.bg} ${t.fg} shadow-[3px_3px_0_rgb(var(--rule))]` : "bg-paper"
                }`}
              >
                <span className="mr-1" aria-hidden>
                  {t.emoji}
                </span>
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="sheet space-y-4 p-5">
          <p className="label mb-0">2 · Label it</p>
          <div>
            <label className="label" htmlFor="mt-title">
              Title
            </label>
            <input id="mt-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. For the drive to Goa" className="input font-hand text-2xl" />
          </div>
          <div>
            <label className="label" htmlFor="mt-desc">
              Liner note <span className="normal-case tracking-normal">(optional)</span>
            </label>
            <textarea
              id="mt-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Why these songs, why this order, why you…"
              className="input font-serif text-[16px]"
            />
            <p className="mt-1 text-right font-mono text-[10px] text-ink-muted">{description.length}/500</p>
          </div>
        </div>

        <div className="sheet p-5">
          <p className="label">4 · Send it to · {to.length} chosen</p>
          <ul className="scroll-thin max-h-64 space-y-1 overflow-y-auto">
            {recipients.map((r) => {
              const on = to.includes(r.id);
              return (
                <li key={r.id}>
                  <label className={`flex cursor-pointer items-center gap-3 rounded-[3px] px-2 py-1.5 transition-colors duration-200 ${on ? "bg-riso-yellow/40" : "hover:bg-paper"}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(r.id)} className="h-4 w-4 accent-ink" />
                    <Avatar url={r.avatar_url} name={r.display_name} seed={r.id} className="h-8 w-8 text-[10px]" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{r.display_name}</span>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {r.connected ? "Connected" : ""}
                      {r.connected && r.score !== null ? " · " : ""}
                      {r.score !== null ? `${r.score}%` : ""}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="space-y-4">
        <div className="sheet p-5">
          <p className="label">3 · The tracklist ({MIXTAPE_MIN} to {MIXTAPE_MAX} songs)</p>
          <TrackPicker value={songs} onChange={setSongs} max={MIXTAPE_MAX} label="Add songs from your playlists" />
        </div>
        {error && <p className="note-err">{error}</p>}
        <button type="submit" disabled={pending} className="btn-primary w-full justify-center py-3 text-sm">
          {pending ? "Recording…" : `Send the tape${to.length > 1 ? ` to ${to.length} people` : ""} →`}
        </button>
        {missing.length > 0 && !error && <p aria-live="polite" className={`text-center font-serif text-[14px] italic ${tried ? "text-riso-red" : "text-ink-muted"}`}>Still needs {missing.join(", ")}.</p>}
      </div>
    </form>
  );
}
