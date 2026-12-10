"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getIcebreakers, sendIcebreaker } from "@/app/actions/icebreakers";
import type { Icebreaker } from "@tunemate/core/icebreakers";
import type { ChatMessage } from "@tunemate/core/api/people";

const TAG_STYLE: Record<Icebreaker["kind"], string> = {
  shared: "bg-riso-yellow text-vinyl",
  different: "bg-riso-blue text-cream",
  open: "bg-paper text-ink",
};

/**
 * Conversation starters for one match. `variant="card"` loads when opened (on a match card);
 * `variant="chat"` sits above the chat composer and sends straight into the conversation.
 */
export function Icebreakers({
  otherId,
  otherName,
  variant,
  defaultOpen = false,
  onSent,
}: {
  otherId: string;
  otherName: string;
  variant: "card" | "chat";
  defaultOpen?: boolean;
  onSent?: (m: ChatMessage) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [questions, setQuestions] = useState<Icebreaker[] | null>(null);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentKey, setSentKey] = useState<string | null>(null);
  const [loading, startLoad] = useTransition();
  const [sending, startSend] = useTransition();

  function load(refresh: boolean) {
    setError(null);
    startLoad(async () => {
      const r = await getIcebreakers(otherId, refresh);
      if (!r.ok) return setError(r.error);
      setQuestions(r.questions);
      setConnectionId(r.connectionId);
    });
  }

  useEffect(() => {
    if (open && !questions && !loading) load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function send(q: Icebreaker) {
    setError(null);
    startSend(async () => {
      const r = await sendIcebreaker(otherId, q.key);
      if (!r.ok) return setError(r.error);
      setSentKey(q.key);
      if (onSent) {
        onSent(r.message);
        setOpen(false); // give the conversation its room back
      }
      else router.push(`/chat/${r.connectionId}`);
    });
  }

  const body = (
    <div className="space-y-2.5 pt-3">
      {error && <p className="note-err">{error}</p>}
      {!questions && loading && (
        <div className="space-y-2" role="status" aria-label="Loading icebreakers">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-14 w-full" />
          ))}
        </div>
      )}
      {questions && (
        <ul className={`space-y-2 transition-opacity duration-300 ${variant === "chat" ? "scroll-thin max-h-[34vh] overflow-y-auto pr-1" : ""} ${loading ? "opacity-50" : "opacity-100"}`}>
          {questions.map((q) => (
            <li key={q.key} className="animate-fade-in rounded-[4px] border-[1.5px] border-ink bg-paper p-3">
              <span className={`inline-block rounded-full border border-ink px-2 py-px font-mono text-[9px] font-bold uppercase tracking-[0.14em] ${TAG_STYLE[q.kind]}`}>
                {q.tag}
              </span>
              <p className="mt-1.5 font-serif text-[16px] leading-snug">{q.text}</p>
              {connectionId && (
                <button type="button" onClick={() => send(q)} disabled={sending} className="btn-ghost btn-sm mt-2">
                  {sentKey === q.key ? "Sent ✓" : variant === "chat" ? "Send this" : "Send in chat →"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {questions && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => load(true)} disabled={loading} className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted underline decoration-riso-red decoration-2 underline-offset-4 hover:text-ink">
            {loading ? "Shuffling…" : "↻ New questions"}
          </button>
          {!connectionId && <span className="font-serif text-[13px] italic text-ink-muted">Connect with {otherName} to send these in a chat.</span>}
        </div>
      )}
    </div>
  );

  return (
    <section className={variant === "chat" ? "border-t-[1.5px] border-dashed border-ink/40 py-2" : "mt-4"}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[32px] w-full items-center justify-between gap-2 text-left"
      >
        <span className="label mb-0">💬 Icebreakers {variant === "card" ? `for ${otherName}` : ""}</span>
        <span className={`font-mono text-xs text-ink-muted transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`} aria-hidden>
          ▾
        </span>
      </button>
      {open && <div className="animate-fade-in">{body}</div>}
    </section>
  );
}
