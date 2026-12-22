"use client";

import { useState, useTransition } from "react";
import { deleteMyAccount } from "@/app/actions/profile";

/** The last section of the profile page: delete the account after typing DELETE. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = typed.trim().toUpperCase() === "DELETE";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || pending) return;
    setError(null);
    start(async () => {
      const r = await deleteMyAccount(typed);
      if (r.error) return setError(r.error);
      // A full load, so nothing from the deleted account stays in the client cache.
      window.location.assign("/login?deleted=1");
    });
  }

  return (
    <section className="sheet p-5" aria-labelledby="delete-account">
      <h2 id="delete-account" className="headline text-2xl">
        Delete account
      </h2>
      <p className="mt-2 text-[15px] text-ink-soft">
        This removes your profile, playlists, taste profile, matches, chats, mixtapes and posts for good. People you talked with lose your
        conversations too. It can&apos;t be undone.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm mt-4">
          Delete my account…
        </button>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="label" htmlFor="confirm-delete">
            Type DELETE to confirm
          </label>
          <input
            id="confirm-delete"
            className="input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={error ? "delete-error" : undefined}
          />
          {error && (
            <p id="delete-error" role="alert" className="note-err">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={!ready || pending} className="btn-danger flex-1">
              {pending ? "Deleting…" : "Delete everything"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setTyped("");
                setError(null);
              }}
              className="btn-ghost"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
