"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { sendConnectionRequest, respondToRequest } from "@/app/actions/social";

export type ConnectionState =
  | { kind: "none" }
  | { kind: "outgoing" }
  | { kind: "incoming"; connectionId: string }
  | { kind: "connected"; connectionId: string }
  | { kind: "unavailable" };

export function ConnectButton({ otherId, initial, compact = false }: { otherId: string; initial: ConnectionState; compact?: boolean }) {
  const [state, setState] = useState<ConnectionState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const size = compact ? "btn-sm" : "";

  if (state.kind === "connected") {
    return (
      <Link href={`/chat/${state.connectionId}`} className={`btn-ink ${size}`}>
        Message →
      </Link>
    );
  }
  if (state.kind === "outgoing") {
    return (
      <span className={`btn cursor-default border-dashed border-ink-muted text-ink-muted ${size}`} aria-live="polite">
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
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" onClick={onClick} disabled={pending} className={`btn-primary ${size}`}>
        {pending ? "…" : state.kind === "incoming" ? "Accept" : "Connect +"}
      </button>
      {error && <span className="text-xs text-riso-redDark">{error}</span>}
    </span>
  );
}
