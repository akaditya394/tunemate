"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/app/actions/social";
import type { LinkPreview } from "@tunemate/core/music/links";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { Icebreakers } from "@/components/Icebreakers";

export interface ChatMessage {
  id: string;
  connection_id: string;
  sender_id: string;
  body: string;
  preview: LinkPreview | null;
  created_at: string;
}

const URL_SPLIT = /(https?:\/\/[^\s<>"]+)/g;

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_SPLIT).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-2">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function ChatRoom({ connectionId, me, otherId, otherName, initial }: { connectionId: string; me: string; otherId: string; otherName: string; initial: ChatMessage[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);

  const add = (m: ChatMessage) =>
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m].sort((a, b) => a.created_at.localeCompare(b.created_at))));

  // Real-time: Supabase streams inserts we're allowed to read (RLS applies).
  useEffect(() => {
    const channel = supabase
      .channel(`chat:${connectionId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `connection_id=eq.${connectionId}` },
        (payload) => add(payload.new as ChatMessage),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, connectionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || pending) return;
    setError(null);
    start(async () => {
      const r = await sendMessage(connectionId, text);
      if (!r.ok) return setError(r.error);
      setDraft("");
      add(r.message as ChatMessage);
    });
  }

  return (
    <>
      <div className="scroll-thin flex-1 overflow-y-auto px-0.5 py-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="mx-auto mt-10 max-w-xs text-center">
            <p className="headline text-3xl">You&apos;re connected!</p>
            <p className="mt-2 font-serif text-[17px] italic text-ink-soft">
              Say hi to {otherName}, or open with a song. Paste a YouTube or Spotify link and it becomes a playable card.
            </p>
            <p className="mt-3 rotate-[-3deg] font-hand text-xl text-riso-blue">pro tip: lead with a deep cut</p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === me;
          const prev = messages[i - 1];
          const showTime = !prev || new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() > 15 * 60 * 1000;
          // Consecutive messages from one person within a few minutes read as one turn: tight spacing, one tail.
          const next = messages[i + 1];
          const joinsPrev = !showTime && prev?.sender_id === m.sender_id && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 3 * 60 * 1000;
          const joinsNext = next?.sender_id === m.sender_id && new Date(next.created_at).getTime() - new Date(m.created_at).getTime() < 3 * 60 * 1000;
          return (
            <div key={m.id} className={showTime ? "" : joinsPrev ? "mt-1" : "mt-4"}>
              {showTime && (
                <div className="my-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted first:mt-2">
                  <span className="rule-dashed flex-1 opacity-30" />
                  {new Date(m.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  <span className="rule-dashed flex-1 opacity-30" />
                </div>
              )}
              <div className={`flex animate-fade-up ${mine ? "justify-end" : "justify-start"}`} style={{ animationDuration: "0.35s" }}>
                <div className={`flex max-w-[85%] flex-col sm:max-w-[72%] ${mine ? "items-end" : "items-start"}`}>
                  {/* A message that is only a song link shows just the song card. */}
                  {!(m.preview && m.body.trim() === m.preview.url) && (
                    <div
                      className={`rounded-[18px] border-[1.5px] px-3.5 py-2 text-[15px] leading-relaxed ${
                        mine
                          ? `border-ink bg-ink text-paper-light ${joinsNext ? "" : "rounded-br-[4px]"}`
                          : `border-ink bg-paper-light text-ink dark:border-white/[0.08] dark:bg-white/[0.06] ${joinsNext ? "" : "rounded-bl-[4px]"}`
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        <Linkified text={m.body} />
                      </p>
                    </div>
                  )}
                  {m.preview && <LinkPreviewCard preview={m.preview} mine={mine} />}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <Icebreakers otherId={otherId} otherName={otherName} variant="chat" defaultOpen={messages.length === 0} onSent={add} />
      <form onSubmit={submit} className="pt-3">
        {error && <p className="note-err mb-2">{error}</p>}
        <div className="flex items-end gap-2 rounded-[24px] border-[1.5px] border-ink bg-paper-light p-1.5 pl-2 transition-colors duration-200 focus-within:border-ink-muted focus-within:shadow-[0_0_0_3px_rgb(var(--riso-yellow)/0.55)] dark:border-white/10 dark:bg-white/[0.04] dark:focus-within:border-white/25">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder="Message, or paste a song link…"
            aria-label="Message"
            className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button type="submit" disabled={pending || !draft.trim()} className="btn-primary h-10 w-10 shrink-0 rounded-full p-0 active:rotate-12" aria-label="Send" data-tip="Send">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" />
            </svg>
          </button>
        </div>
      </form>
    </>
  );
}
