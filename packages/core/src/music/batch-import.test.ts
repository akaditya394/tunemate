import { describe, expect, it } from "vitest";
import { describeBatch, IMPORT_BATCH_SIZE, importInBatches, type BatchResult } from "./batch-import";

const ids = Array.from({ length: 8 }, (_, i) => `pl${i}`);
const okAll = async (batch: string[]): Promise<BatchResult> => ({ ok: true, data: batch.map((id) => ({ id, ok: true })) });

describe("importInBatches", () => {
  it("imports everything a few at a time and reports progress", async () => {
    const calls: string[][] = [];
    const progress: number[] = [];
    const s = await importInBatches(ids, async (b) => (calls.push(b), okAll(b)), (done) => progress.push(done));
    expect(s.imported).toBe(8);
    expect(calls.every((c) => c.length <= IMPORT_BATCH_SIZE)).toBe(true);
    expect(calls.flat()).toEqual(ids);
    expect(progress.at(-1)).toBe(8);
    expect(describeBatch(s, 8)).toEqual({ tone: "ok", text: "Imported 8 playlists. Your DNA and matches are updated." });
  });

  it("stops at the first refusal and says how far it got", async () => {
    let n = 0;
    const s = await importInBatches(ids, async (b) => (n++ === 1 ? { ok: false, error: "Slow down a little.", reconnect: false } : okAll(b)));
    expect(s.imported).toBe(IMPORT_BATCH_SIZE);
    expect(n).toBe(2);
    expect(describeBatch(s, 8).text).toBe(`Imported ${IMPORT_BATCH_SIZE} playlists of 8, then stopped: Slow down a little.`);
  });

  it("keeps going past single playlists that fail, and survives a dropped connection", async () => {
    const s = await importInBatches(["a", "b", "c", "d"], async (b) => ({ ok: true, data: b.map((id) => ({ id, ok: id !== "b", message: id === "b" ? "Private playlist" : undefined })) }));
    expect(s.imported).toBe(3);
    expect(describeBatch(s, 4).text).toBe("Imported 3 playlists. 1 didn't work: Private playlist");
    const dropped = await importInBatches(["a"], () => Promise.reject(new Error("offline")));
    expect(dropped.stoppedWith).toMatch(/Lost touch/);
  });
});
