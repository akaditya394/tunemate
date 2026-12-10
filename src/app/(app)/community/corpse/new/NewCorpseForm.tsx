"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCorpse } from "@/app/actions/corpse";
import { CORPSE_LENGTH, CORPSE_MODES, MAX_FRIENDS, TURN_HOURS, type CorpseMode } from "@tunemate/core/corpse/shared";
import type { LibrarySong } from "@tunemate/core/community/shared";
import type { Sendable } from "@/lib/community/server";
import { TrackPicker } from "@/components/community/TrackPicker";
import { Avatar } from "@/components/Art";

const hoursLabel = (h: number) => (h < 24 ? `${h} hours` : h === 24 ? "1 day" : `${h / 24} days`);

export function NewCorpseForm({ people, preselect }: { people: Sendable[]; preselect: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<CorpseMode>(preselect ? "duo" : people.length ? "duo" : "open");
  const [theme, setTheme] = useState("");
  const [hours, setHours] = useState<number>(24);
  const [invite, setInvite] = useState<string[]>(preselect ? [preselect] : []);
  const [song, setSong] = useState<LibrarySong[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Set by a send with something missing: the live hint below then turns red rather than freezing a copy as an error.
  const [tried, setTried] = useState(false);
  const [pending, start] = useTransition();

  const limit = mode === "duo" ? 1 : mode === "friends" ? MAX_FRIENDS : 0;
  const chosen = invite.slice(0, limit);
  const toggle = (id: string) =>
    setInvite((xs) => (mode === "duo" ? (xs[0] === id ? [] : [id]) : xs.includes(id) ? xs.filter((x) => x !== id) : xs.length >= MAX_FRIENDS ? xs : [...xs, id]));
  const missing = [
    !song.length && "an opening song",
    mode === "duo" && chosen.length !== 1 && "someone to play with",
    mode === "friends" && chosen.length < 2 && `${2 - chosen.length} more player${chosen.length === 1 ? "" : "s"}`,
  ].filter(Boolean);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length) return setTried(true);
    setError(null);
    start(async () => {
      const r = await createCorpse({ theme, mode, turnHours: hours, inviteeIds: chosen, firstTrackId: song[0].track_id });
      if (!r.ok) return setError(r.error);
      router.push(`/community/corpse/${r.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-5">
        <fieldset className="sheet p-5">
          <legend className="sr-only">Who plays</legend>
          <p className="label">1 · Who plays</p>
          <div className="grid gap-2">
            {CORPSE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                disabled={m.id !== "open" && !people.length}
                className={`rounded-[4px] border-[1.5px] border-ink px-3 py-2 text-left transition duration-200 ease-out enabled:hover:-translate-y-px disabled:opacity-40 ${
                  mode === m.id ? "bg-riso-blue text-cream shadow-[3px_3px_0_rgb(var(--rule))]" : "bg-paper"
                }`}
              >
                <span className="block text-[13px] font-semibold">{m.label}</span>
                <span className={`block font-serif text-[12px] italic leading-snug ${mode === m.id ? "text-cream/80" : "text-ink-muted"}`}>{m.hint}</span>
              </button>
            ))}
          </div>
          {!people.length && <p className="mt-3 font-serif text-sm italic text-ink-muted">Match or connect with people to invite them. Open games work for everyone.</p>}
        </fieldset>

        {mode !== "open" && (
          <div className="sheet p-5">
            <p className="label">
              2 · Invite {mode === "duo" ? "one person" : `2 to ${MAX_FRIENDS} people`} · {chosen.length} chosen
            </p>
            <ul className="scroll-thin max-h-64 space-y-1 overflow-y-auto">
              {people.map((p) => {
                const on = chosen.includes(p.id);
                const order = chosen.indexOf(p.id);
                return (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-center gap-3 rounded-[3px] px-2 py-1.5 transition-colors duration-200 ${on ? "bg-riso-yellow/40" : "hover:bg-paper"}`}>
                      <input type={mode === "duo" ? "radio" : "checkbox"} name="invite" checked={on} onChange={() => toggle(p.id)} className="h-4 w-4 accent-ink" />
                      <Avatar url={p.avatar_url} name={p.display_name} seed={p.id} className="h-8 w-8 text-[10px]" />
                      <span className="min-w-0 flex-1 truncate font-semibold">{p.display_name}</span>
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {on && mode === "friends" ? `Plays ${order + 2}${["nd", "rd", "th", "th", "th"][order]}` : p.connected ? "Connected" : p.score !== null ? `${p.score}%` : ""}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="sheet space-y-4 p-5">
          <p className="label mb-0">{mode === "open" ? "2" : "3"} · House rules</p>
          <div>
            <label className="label" htmlFor="ec-theme">
              Theme <span className="normal-case tracking-normal">(optional)</span>
            </label>
            <input id="ec-theme" value={theme} onChange={(e) => setTheme(e.target.value)} maxLength={80} placeholder="e.g. Songs for a night drive" className="input font-hand text-2xl" />
          </div>
          <div>
            <label className="label" htmlFor="ec-hours">
              Time for each turn
            </label>
            <select id="ec-hours" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="input">
              {TURN_HOURS.map((h) => (
                <option key={h} value={h}>
                  {hoursLabel(h)}
                </option>
              ))}
            </select>
            <p className="mt-1.5 font-serif text-[13px] italic text-ink-muted">
              {mode === "open" ? "If someone takes a turn and runs out of time, it opens up again." : "Miss your turn and it passes to the next player."}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="sheet p-5">
          <p className="label">{mode === "open" ? "3" : "4"} · The opening song</p>
          <p className="mb-3 font-serif text-[14px] italic text-ink-muted">
            The next player sees only this song. Each player sees only the song before theirs, until all {CORPSE_LENGTH} are revealed.
          </p>
          <TrackPicker value={song} onChange={setSong} max={1} label="Pick the first song" />
        </div>
        {error && (
          <p role="alert" className="note-err">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full justify-center py-3 text-sm">
          {pending ? "Starting…" : "Start the chain →"}
        </button>
        {missing.length > 0 && !error && <p aria-live="polite" className={`text-center font-serif text-[14px] italic ${tried ? "text-riso-red" : "text-ink-muted"}`}>Still needs {missing.join(", ")}.</p>}
      </div>
    </form>
  );
}
