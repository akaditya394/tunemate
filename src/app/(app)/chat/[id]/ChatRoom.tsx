"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/app/actions/social";
import type { ChatMessage } from "@tunemate/core/api/people";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { Icebreakers } from "@/components/Icebreakers";
import { LocalTime } from "@/components/LocalTime";

export type { ChatMessage };

/** Messages shown before the server confirms them carry a temporary id with this prefix. */
const PENDING = "pending:";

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

  // Sending is optimistic: the message shows at once, marked as sending, and the server's copy replaces it.
  // The song preview is fetched on the server, so it appears when the real message arrives.
  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setError(null);
    setDraft("");
    const tempId = PENDING + crypto.randomUUID();
    setMessages((prev) => [...prev, { id: tempId, connection_id: connectionId, sender_id: me, body: text, preview: null, created_at: new Date().toISOString() } as ChatMessage]);
    const r = await sendMessage(connectionId, text).catch(() => ({ ok: false as const, error: "Couldn't send. Check your connection and try again." }));
    if (!r.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft((d) => d || text);
      setError(r.error);
      return;
    }
    const real = r.message as ChatMessage;
    // Real-time may already have delivered the real message: then just drop the placeholder.
    setMessages((prev) => (prev.some((m) => m.id === real.id) ? prev.filter((m) => m.id !== tempId) : prev.map((m) => (m.id === tempId ? real : m))));
  }

  return (
    <>
      <div className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-0.5 py-4 pr-2" aria-live="polite">
        {messages.length === 0 && (
          <div className="mt-6">
            <p className="display text-[34px] sm:text-[48px]">You both said yes</p>
            <p className="mt-4 max-w-[44ch] text-[20px] leading-snug text-ink-soft">
              Say hi to {otherName}, or open with a song. Paste a YouTube or Spotify link and it plays right here.
            </p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === me;
          const prev = messages[i - 1];
          const showTime = !prev || new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() > 15 * 60 * 1000;
          // Consecutive messages from one person within a few minutes read as one turn: tight spacing, one name.
          const joinsPrev = !showTime && prev?.sender_id === m.sender_id && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 3 * 60 * 1000;
          return (
            <div key={m.id} className={showTime ? "" : joinsPrev ? "mt-1.5" : "mt-4"}>
              {showTime && (
                <div className="my-7 text-center text-[14px] text-ink-muted first:mt-2">
                  <LocalTime iso={m.created_at} options={{ month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }} />
                </div>
              )}
              <div className={`flex animate-fade-up ${mine ? "justify-end" : ""}`} aria-busy={m.id.startsWith(PENDING) || undefined}>
                <div className={`flex max-w-[88%] flex-col transition-opacity duration-200 sm:max-w-[70%] ${mine ? "items-end" : "items-start"} ${m.id.startsWith(PENDING) ? "opacity-60" : ""}`}>
                  {!joinsPrev && !mine && <span className="mb-0.5 text-[15px] font-bold">{otherName}</span>}
                  {/* A message that is only a song link shows just the song. */}
                  {!(m.preview && m.body.trim() === m.preview.url) && (
                    <p className={`whitespace-pre-wrap break-words text-[17px] leading-snug ${mine ? "rounded-[18px] bg-ink/10 px-4 py-2.5 text-left" : "py-0.5"}`}>
                      <Linkified text={m.body} />
                    </p>
                  )}
                  {m.preview && <LinkPreviewCard preview={m.preview} mine={mine} />}
                  {m.id.startsWith(PENDING) && <span className="mt-1 text-[15px] text-ink-muted">Sending…</span>}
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
        <div className="flex items-end gap-2 rounded-[28px] border border-ink bg-ink/[0.06] p-1.5 focus-within:border-[rgb(var(--ink))]">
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
            placeholder="Message or song link"
            aria-label="Message"
            className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-4 py-[10px] text-[16px] text-ink outline-none placeholder:text-ink-muted"
          />
          <button type="submit" disabled={!draft.trim()} className="btn-primary shrink-0">
            Send
          </button>
        </div>
      </form>
    </>
  );
}
