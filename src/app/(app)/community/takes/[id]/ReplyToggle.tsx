"use client";

import { useState } from "react";
import { CommentForm } from "@/components/community/CommentForm";

export function ReplyToggle({ takeId, parentId, name }: { takeId: string; parentId: string; name: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted hover:text-ink">
        ↩ Reply
      </button>
    );
  }
  return (
    <div className="mt-1 w-full animate-fade-in">
      <CommentForm kind="take" targetId={takeId} parentId={parentId} placeholder={`Reply to ${name}…`} autoFocus onDone={() => setOpen(false)} />
    </div>
  );
}
