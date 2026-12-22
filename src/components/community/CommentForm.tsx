"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { commentOnSubmission, commentOnTake } from "@/app/actions/community";

/** One-line comment box. For hot takes, `parentId` makes it a reply. */
export function CommentForm({
  kind,
  targetId,
  parentPath,
  parentId,
  placeholder = "Add a comment…",
  autoFocus = false,
  onDone,
}: {
  kind: "take" | "submission";
  targetId: string;
  /** For submissions: the challenge id, to refresh the right page. */
  parentPath?: string;
  parentId?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!body.trim()) return;
        setError(null);
        start(async () => {
          const r = kind === "take" ? await commentOnTake(targetId, body, parentId) : await commentOnSubmission(targetId, parentPath ?? "", body);
          if (!r.ok) return setError(r.error);
          setBody("");
          onDone?.();
          router.refresh();
        });
      }}
      className="space-y-1"
    >
      <div className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={500}
          placeholder={placeholder}
          aria-label={placeholder}
          autoFocus={autoFocus}
          className="input py-1.5 text-[15px]"
        />
        <button type="submit" disabled={pending || !body.trim()} className="btn-ink btn-sm shrink-0">
          {pending ? "…" : parentId ? "Reply" : "Post"}
        </button>
      </div>
      {error && <p className="note-err">{error}</p>}
    </form>
  );
}
