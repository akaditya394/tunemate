"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { sendConnectionRequest, respondToRequest } from "@/app/actions/social";

import type { ConnectionState } from "@tunemate/core/connections";
export type { ConnectionState };

export function ConnectButton({ otherId, initial, compact = false, quiet = false }: { otherId: string; initial: ConnectionState; compact?: boolean; quiet?: boolean }) {
  const [state, setState] = useState<ConnectionState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const size = compact ? "btn-sm" : "";
  // Next to a louder button, this one steps back.
  const tone = quiet ? "btn-ghost" : "btn-primary";

  if (state.kind === "connected") {
    return (
      <Link href={`/chat/${state.connectionId}`} className={`${tone} ${size}`}>
        Message
      </Link>
    );
  }
  if (state.kind === "outgoing") {
    return (
      <span className={`btn cursor-default text-ink-soft ${size}`} aria-live="polite">
        Request sent
      </span>
    );
  }
  if (state.kind === "unavailable") return null;

  const onClick = () =>
    start(async () => {
      setError(null);
      if (state.kind === "incoming") {
        const r = await respondToRequest(state.connectionId, true);
        if (!r.ok) return setError(r.error);
        setState({ kind: "connected", connectionId: state.connectionId });
        return;
      }
      const r = await sendConnectionRequest(otherId);
      if (!r.ok) return setError(r.error);
      if (r.status === "accepted") {
        // We accepted their earlier request; reload to get the chat id.
        window.location.reload();
        return;
      }
      setState(r.status === "pending" ? { kind: "outgoing" } : { kind: "unavailable" });
    });

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={onClick} disabled={pending} className={`${tone} ${size}`}>
        {pending ? "…" : state.kind === "incoming" ? "Accept" : "Connect"}
      </button>
      {error && <span className="text-[15px] text-riso-redDark">{error}</span>}
    </span>
  );
}
