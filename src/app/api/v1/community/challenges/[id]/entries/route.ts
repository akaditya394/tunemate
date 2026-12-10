import { outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { submitChallenge } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Enter with exactly five songs from your playlists. Body: { entries: [{ trackId, note? }] } */
export const POST = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ entries: { trackId: string; note?: string }[] }>(req);
  const entries = Array.isArray(b.entries) && b.entries.length <= 10 ? b.entries : null;
  if (!entries || !entries.every((e) => e && typeof e.trackId === "string" && (e.note === undefined || typeof e.note === "string"))) {
    throw new ServiceError("`entries` must be a list of { trackId, note? }.");
  }
  return outcome(await submitChallenge(ctx, id, entries));
});
