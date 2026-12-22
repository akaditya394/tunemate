"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moderateReport } from "@/app/actions/community";

export function ModerateButtons({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (action: "hide" | "dismiss") =>
    start(async () => {
      const r = await moderateReport(reportId, action);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={pending} onClick={() => run("hide")} className="btn-danger btn-sm">
        Hide it
      </button>
      <button type="button" disabled={pending} onClick={() => run("dismiss")} className="btn-ghost btn-sm">
        Dismiss report
      </button>
      {error && <span className="text-[15px] text-riso-redDark">{error}</span>}
    </div>
  );
}
