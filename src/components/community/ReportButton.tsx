"use client";

import { useState, useTransition } from "react";
import { reportContent } from "@/app/actions/community";
import { REPORT_REASONS, type ReportTarget } from "@tunemate/core/community/shared";

/** Flag a post for the admins. Opens a small inline form; one report per member per post. */
export function ReportButton({ type, targetId }: { type: ReportTarget; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("inappropriate");
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (done) return <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Reported · thanks</span>;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="font-mono text-[10px] uppercase tracking-wider text-ink-muted transition-colors hover:text-riso-red"
      >
        ⚑ Report
      </button>
      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await reportContent(type, targetId, reason, details);
              if (!r.ok) return setError(r.error);
              setDone(true);
            });
          }}
          className="glass-float absolute right-0 z-30 mt-2 w-64 animate-fade-in space-y-2 rounded-[4px] border-[1.5px] border-ink bg-paper-light p-3 shadow-[4px_4px_0_rgb(var(--rule))]"
        >
          <p className="label mb-0">What&apos;s wrong?</p>
          {REPORT_REASONS.map((r) => (
            <label key={r.id} className="flex items-center gap-2 text-sm">
              <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="accent-ink" />
              {r.label}
            </label>
          ))}
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={2} placeholder="Anything else? (optional)" className="input text-sm" />
          {error && <p className="note-err">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={pending} className="btn-primary btn-sm">
              {pending ? "Sending…" : "Report"}
            </button>
          </div>
        </form>
      )}
    </span>
  );
}
