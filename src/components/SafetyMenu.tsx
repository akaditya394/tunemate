"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { blockUser, reportUser } from "@/app/actions/social";

import { REPORT_REASONS } from "@tunemate/core/api/people";

const REASONS = REPORT_REASONS.map((r) => ({ value: r.id, label: r.label }));

/** "⋯" menu with Block and Report, shown on every profile and chat. */
export function SafetyMenu({ otherId, otherName, connectionId }: { otherId: string; otherName: string; connectionId?: string }) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"block" | "report" | null>(null);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const close = () => {
    setDialog(null);
    setError(null);
    setDone(null);
  };

  // Escape closes the dialog, or the menu.
  useEffect(() => {
    if (!open && !dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setDialog(null);
      setError(null);
      setDone(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, dialog]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-label="Safety options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 place-items-center rounded-full border-[1.5px] border-transparent text-ink-soft transition hover:border-ink"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="sheet glass-float absolute right-0 z-30 mt-1 w-48 overflow-hidden py-1 shadow-[4px_4px_0_rgb(var(--rule))] animate-fade-in">
          <button role="menuitem" className="block w-full px-4 py-2 text-left font-mono text-xs uppercase tracking-wider hover:bg-riso-yellow dark:hover:bg-white/10" onClick={() => { setOpen(false); setDialog("report"); }}>
            Report
          </button>
          <button role="menuitem" className="block w-full px-4 py-2 text-left font-mono text-xs uppercase tracking-wider text-riso-red hover:bg-riso-red hover:text-cream" onClick={() => { setOpen(false); setDialog("block"); }}>
            Block {otherName}
          </button>
        </div>
      )}

      {/* Rendered at the top of the page: inside the frosted header, its blur trapped the dialog under the chat. */}
      {dialog && createPortal(
        <div className="fixed inset-0 z-50 grid place-items-end bg-vinyl/60 p-4 backdrop-blur-[2px] dark:bg-black/70 dark:backdrop-blur-sm animate-fade-in sm:place-items-center" onClick={close}>
          <div role="dialog" aria-modal="true" className="sheet glass-float w-full max-w-sm p-5 shadow-[6px_6px_0_rgb(var(--rule))] animate-fade-up" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <>
                <p className="font-serif text-[17px] italic">{done}</p>
                <button className="btn-ghost mt-4 w-full" onClick={close}>Close</button>
              </>
            ) : dialog === "block" ? (
              <>
                <h2 className="headline text-3xl">Block {otherName}?</h2>
                <p className="mt-2 text-sm text-ink-soft">
                  You won&apos;t see each other in matches, they can&apos;t message you, and any chat is closed. They aren&apos;t notified.
                </p>
                {error && <p className="note-err mt-3">{error}</p>}
                <div className="mt-5 flex gap-2">
                  <button className="btn-ghost flex-1" onClick={close}>Cancel</button>
                  <button
                    className="btn-danger flex-1"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const r = await blockUser(otherId);
                        if (!r.ok) return setError(r.error);
                        router.push("/matches");
                        router.refresh();
                      })
                    }
                  >
                    {pending ? "Blocking…" : "Block"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="headline text-3xl">Report {otherName}</h2>
                <p className="mt-2 text-sm text-ink-soft">Reports are private. Our team reviews every one.</p>
                <div className="mt-4 space-y-1">
                  {REASONS.map((r) => (
                    <label key={r.value} className="flex cursor-pointer items-center gap-3 rounded-[3px] px-2 py-1.5 text-sm hover:bg-riso-yellow/60">
                      <input type="radio" name="reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-[#e5432d]" />
                      {r.label}
                    </label>
                  ))}
                </div>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Anything else we should know? (optional)"
                  className="input mt-3"
                />
                {error && <p className="note-err mt-2">{error}</p>}
                <div className="mt-4 flex gap-2">
                  <button className="btn-ghost flex-1" onClick={close}>Cancel</button>
                  <button
                    className="btn-primary flex-1"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const r = await reportUser({ otherId, reason, details, connectionId });
                        if (!r.ok) return setError(r.error);
                        setDone("Thanks. Your report was sent. You can also block this person from the same menu.");
                      })
                    }
                  >
                    {pending ? "Sending…" : "Send report"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
