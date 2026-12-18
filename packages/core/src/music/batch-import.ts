/**
 * Importing many playlists from a connected account, a few per request: one request per playlist
 * would be slow to start, and all of them at once would run past the server's time limit.
 * Shared by the website's picker and the app's.
 */

/** Playlists per request. Each request must finish well inside the server's 60-second limit. */
export const IMPORT_BATCH_SIZE = 3;

export interface ImportOutcome {
  id: string;
  ok: boolean;
  playlistId?: string;
  message?: string;
}

export type BatchResult = { ok: true; data?: ImportOutcome[] } | { ok: false; error: string; reconnect?: boolean };

export interface BatchSummary {
  imported: number;
  failed: ImportOutcome[];
  /** Set when the run stopped early (rate limit, expired connection, server error). */
  stoppedWith: string | null;
  reconnect: boolean;
}

/**
 * Runs `importBatch` over `ids` in batches, reporting progress after each one.
 * Stops at the first request that fails outright: the rest would fail the same way.
 */
export async function importInBatches(
  ids: string[],
  importBatch: (ids: string[]) => Promise<BatchResult>,
  onProgress?: (done: number, total: number) => void,
): Promise<BatchSummary> {
  const summary: BatchSummary = { imported: 0, failed: [], stoppedWith: null, reconnect: false };
  onProgress?.(0, ids.length);
  for (let i = 0; i < ids.length; i += IMPORT_BATCH_SIZE) {
    const batch = ids.slice(i, i + IMPORT_BATCH_SIZE);
    let r: BatchResult;
    try {
      r = await importBatch(batch);
    } catch {
      r = { ok: false, error: "Lost touch with the server. Check your connection and try again." };
    }
    if (!r.ok) {
      summary.stoppedWith = r.error;
      summary.reconnect = Boolean(r.reconnect);
      break;
    }
    for (const o of r.data ?? []) {
      if (o.ok) summary.imported++;
      else summary.failed.push(o);
    }
    onProgress?.(Math.min(i + batch.length, ids.length), ids.length);
  }
  return summary;
}

/** One line for the member once a run ends. */
export function describeBatch(s: BatchSummary, total: number): { tone: "ok" | "err"; text: string } {
  const plural = (n: number) => `${n} playlist${n === 1 ? "" : "s"}`;
  if (s.stoppedWith) {
    return {
      tone: "err",
      text: s.imported
        ? `Imported ${plural(s.imported)} of ${total}, then stopped: ${s.stoppedWith}`
        : s.stoppedWith,
    };
  }
  if (!s.imported) return { tone: "err", text: s.failed[0]?.message ?? "Nothing was imported." };
  if (s.failed.length) {
    return { tone: "err", text: `Imported ${plural(s.imported)}. ${s.failed.length} didn't work: ${s.failed[0].message ?? "unknown error"}` };
  }
  return { tone: "ok", text: `Imported ${plural(s.imported)}. Your DNA and matches are updated.` };
}
