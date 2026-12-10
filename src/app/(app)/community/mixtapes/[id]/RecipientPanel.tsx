"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { respondToMixtape, setMixtapeSaved } from "@/app/actions/community";

/** What the person who received the tape can do: keep it on their profile and write back. */
export function RecipientPanel({ mixtapeId, creatorName, saved, response }: { mixtapeId: string; creatorName: string; saved: boolean; response: string | null }) {
  const router = useRouter();
  const [isSaved, setSaved] = useState(saved);
  const [editing, setEditing] = useState(!response);
  const [draft, setDraft] = useState(response ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section className="sheet space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="headline text-2xl">Keep it?</h2>
          <p className="font-serif text-[15px] italic text-ink-muted">Saved tapes show on your profile shelf.</p>
        </div>
        <button
          type="button"
          disabled={pending}
          aria-pressed={isSaved}
          onClick={() =>
            start(async () => {
              const next = !isSaved;
              setSaved(next);
              const r = await setMixtapeSaved(mixtapeId, next);
              if (!r.ok) {
                setSaved(!next);
                setError(r.error);
              }
            })
          }
          className={isSaved ? "btn-ink" : "btn-ghost"}
        >
          {isSaved ? "✓ On your shelf" : "Save to profile"}
        </button>
      </div>

      <div className="border-t-[1.5px] border-dashed border-ink/30 pt-4">
        <h2 className="label">Write back to {creatorName}</h2>
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              start(async () => {
                const r = await respondToMixtape(mixtapeId, draft);
                if (!r.ok) return setError(r.error);
                setEditing(false);
                router.refresh();
              });
            }}
            className="space-y-2"
          >
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={3} placeholder="Track 3 wrecked me. Where did you find it?" className="input font-serif text-[16px]" />
            <div className="flex justify-end gap-2">
              {response && (
                <button type="button" onClick={() => setEditing(false)} className="btn-ghost btn-sm">
                  Cancel
                </button>
              )}
              <button type="submit" disabled={pending || !draft.trim()} className="btn-primary btn-sm">
                {pending ? "Sending…" : "Send reply"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            <p className="rounded-[10px] rounded-tr-[2px] border-[1.5px] border-ink bg-ink px-3 py-2 font-serif text-[16px] italic text-paper-light">“{draft}”</p>
            <button type="button" onClick={() => setEditing(true)} className="font-mono text-[10px] uppercase tracking-wider text-ink-muted hover:text-ink">
              Edit reply
            </button>
          </div>
        )}
        {error && <p className="note-err mt-2">{error}</p>}
      </div>
    </section>
  );
}
