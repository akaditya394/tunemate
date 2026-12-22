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
          <h2 className="headline text-2xl">Want to keep it?</h2>
          <p className="text-[15px] text-ink-muted">Mixtapes you keep show on your profile.</p>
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
          {isSaved ? "Kept" : "Keep it"}
        </button>
      </div>

      <div className="border-t border-ink/30 pt-4">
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
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={3} placeholder="Track 3 wrecked me. Where did you find it?" className="input text-[16px]" />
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
            <p className="border-l-2 border-ink pl-3 text-[19px]">“{draft}”</p>
            <button type="button" onClick={() => setEditing(true)} className="text-[15px] text-ink-muted hover:text-ink">
              Edit reply
            </button>
          </div>
        )}
        {error && <p className="note-err mt-2">{error}</p>}
      </div>
    </section>
  );
}
