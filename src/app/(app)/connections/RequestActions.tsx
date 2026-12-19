"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { respondToRequest } from "@/app/actions/social";

export function RequestActions({ connectionId }: { connectionId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const respond = (accept: boolean) =>
    start(async () => {
      const r = await respondToRequest(connectionId, accept);
      if (!r.ok) return setError(r.error);
      if (accept) router.push(`/chat/${connectionId}`);
      else router.refresh();
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => respond(false)} className="btn-ghost btn-sm">
          Pass
        </button>
        <button type="button" disabled={pending} onClick={() => respond(true)} className="btn-primary btn-sm">
          Accept
        </button>
      </div>
      {error && <span className="text-[13px] text-riso-redDark">{error}</span>}
    </div>
  );
}
