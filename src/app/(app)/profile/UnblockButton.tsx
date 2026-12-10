"use client";

import { useTransition } from "react";
import { unblockUser } from "@/app/actions/social";

export function UnblockButton({ otherId }: { otherId: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => void (await unblockUser(otherId)))} className="btn-ghost btn-sm">
      {pending ? "…" : "Unblock"}
    </button>
  );
}
