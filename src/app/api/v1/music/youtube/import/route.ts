import { json, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { importFromAccount } from "@/server/services/music";
import type { ImportOutcome } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";
// A few playlists per request (see core/music/batch-import), each fetched, then matches recomputed.
export const maxDuration = 60;

/** Import picked playlists from the connected account. Per-playlist results are 200; a refusal is 4xx. */
export const POST = route(async (ctx, req) => {
  const { ids } = await readJson<{ ids: string[] }>(req);
  if (!Array.isArray(ids)) throw new ServiceError("Pick at least one playlist.");
  const r = await importFromAccount(ctx, "youtube", ids.filter((i): i is string => typeof i === "string"));
  if (!r.ok) throw new ServiceError(r.error, r.reconnect ? 409 : 400, r.reconnect ? "reconnect" : "rejected");
  return json<{ data: ImportOutcome[] }>({ data: r.data ?? [] });
});
