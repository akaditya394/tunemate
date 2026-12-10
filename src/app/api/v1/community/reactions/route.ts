import { body, outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { react } from "@/server/services/community";

export const dynamic = "force-dynamic";

const KINDS = ["mixtape", "sotd", "submission"] as const;

/** React (one emoji per member per item; null removes it). Body: { kind, targetId, emoji, position? } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ kind: string; targetId: string; emoji: string | null; position?: number }>(req);
  const kind = KINDS.find((k) => k === b.kind);
  if (!kind) throw new ServiceError("`kind` must be mixtape, sotd or submission.");
  const emoji = b.emoji === null ? null : body.str(b.emoji, "emoji");
  return outcome(await react(ctx, kind, body.str(b.targetId, "targetId"), emoji, b.position === undefined ? 0 : body.num(b.position, "position")));
});
