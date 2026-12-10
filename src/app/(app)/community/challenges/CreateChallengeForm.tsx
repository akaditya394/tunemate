"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createChallenge } from "@/app/actions/community";

export function CreateChallengeForm() {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState("Five songs ");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState(today);
  const [days, setDays] = useState(7);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startT] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        startT(async () => {
          // A start date of today opens it immediately; a later date opens at that day's start (UTC).
          const startsAt = start === today ? new Date().toISOString() : `${start}T00:00:00Z`;
          const r = await createChallenge({ title, description, startsAt, days });
          if (!r.ok) return setMsg({ ok: false, text: r.error });
          setMsg({ ok: true, text: "Challenge created." });
          setTitle("Five songs ");
          setDescription("");
          router.refresh();
        });
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ch-title">
          Prompt
        </label>
        <input id="ch-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ch-desc">
          Description <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <textarea id="ch-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} rows={2} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="ch-start">
          Starts
        </label>
        <input id="ch-start" type="date" min={today} value={start} onChange={(e) => setStart(e.target.value)} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="ch-days">
          Runs for
        </label>
        <select id="ch-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="input">
          <option value={1}>1 day (daily)</option>
          <option value={3}>3 days</option>
          <option value={7}>1 week</option>
          <option value={14}>2 weeks</option>
        </select>
      </div>
      {msg && <p className={`sm:col-span-2 ${msg.ok ? "note-ok" : "note-err"}`}>{msg.text}</p>}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Creating…" : "Create challenge"}
        </button>
      </div>
    </form>
  );
}
