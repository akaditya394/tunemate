import { body, found, json, outcome, readJson, route } from "@/server/api";
import { getMixtape } from "@/server/services/mixtapes";
import { deleteMixtape, setMixtapeSaved } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** A tape. Opening one sent to you marks it played. */
export const GET = route<{ id: string }>(async (ctx, _req, { id }) => json(found(await getMixtape(ctx, id), "This mixtape")));

/** Keep a tape sent to you on your profile shelf, or take it off. Body: { saved } */
export const PATCH = route<{ id: string }>(async (ctx, req, { id }) => {
  const b = await readJson<{ saved: boolean }>(req);
  return outcome(await setMixtapeSaved(ctx, id, body.bool(b.saved, "saved")));
});

/** Delete a tape you made (for everyone). */
export const DELETE = route<{ id: string }>(async (ctx, _req, { id }) => outcome(await deleteMixtape(ctx, id)));
