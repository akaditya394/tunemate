"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getIcebreakers, sendIcebreaker } from "@/app/actions/icebreakers";
import type { Icebreaker } from "@tunemate/core/icebreakers";
import type { ChatMessage } from "@tunemate/core/api/people";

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
    <div className="space-y-2.5 pt-1">
      {error && <p className="note-err">{error}</p>}
      {!questions && loading && (
        <div className="space-y-2" role="status" aria-label="Loading icebreakers">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-14 w-full" />
          ))}
        </div>
      )}
      {questions && (
        <ul className={`transition-opacity duration-300 ${variant === "chat" ? "scroll-thin max-h-[34vh] overflow-y-auto pr-1" : ""} ${loading ? "opacity-50" : "opacity-100"}`}>
          {questions.map((q) => {
            const line = (
              <>
                <span className="text-[17px] font-semibold leading-snug">{q.text}</span>
                <span className="mt-1 flex justify-between gap-3 text-[15px] text-ink-muted">
                  {q.tag}
                  {connectionId && <span className="font-bold text-ink">{sentKey === q.key ? "Sent" : "Send this"}</span>}
                </span>
              </>
            );
            // Connected: each opener sends straight away. Not yet: it's just there to read.
            return (
              <li key={q.key} className="animate-fade-in">
                {connectionId ? (
                  <button type="button" onClick={() => send(q)} disabled={sending} className="row w-[calc(100%+16px)] !flex-col !items-stretch !gap-0 py-3 text-left">
                    {line}
                  </button>
                ) : (
                  <div className="flex flex-col py-3">{line}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {questions && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => load(true)} disabled={loading} className="text-[15px] font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-ink">
            {loading ? "Shuffling…" : "Give me others"}
          </button>
          {!connectionId && <span className="text-[15px] text-ink-muted">Connect with {otherName} to send these in a chat.</span>}
        </div>
      )}
    </div>
  );

  return (
    <section className={`border-t border-ink ${variant === "chat" ? "py-1" : "pt-2"}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
      >
        <span className="text-[18px] font-bold">{variant === "card" ? `What to say to ${otherName}` : "Stuck? Send one of these"}</span>
        <span className={`text-[18px] font-bold transition-transform duration-300 ease-out ${open ? "rotate-45" : ""}`} aria-hidden>
          +
        </span>
      </button>
      {open && <div className="animate-fade-in">{body}</div>}
    </section>
  );
}
