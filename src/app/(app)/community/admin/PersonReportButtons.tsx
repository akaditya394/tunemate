"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { settlePersonReport } from "@/app/actions/community";

export function PersonReportButtons({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (action: "resolve" | "dismiss") =>
    start(async () => {
      const r = await settlePersonReport(reportId, action);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={pending} onClick={() => run("resolve")} className="btn-ink btn-sm">
        Dealt with it
      </button>
      <button type="button" disabled={pending} onClick={() => run("dismiss")} className="btn-ghost btn-sm">
        Dismiss
      </button>
      {error && <span className="text-[15px] text-riso-redDark">{error}</span>}
    </div>
  );
}
