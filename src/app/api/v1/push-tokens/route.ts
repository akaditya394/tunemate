import { isPushToken, type PushTokenInput } from "@tunemate/core/push";
import { json, outcome, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { registerPushToken, removePushToken } from "@/server/push";

export const dynamic = "force-dynamic";

function token(x: unknown): string {
  if (!isPushToken(x)) throw new ServiceError("`token` must be an Expo push token.");
  return x;
}

/** Turn on push for this device. Body: { token, platform } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<PushTokenInput>(req);
  if (b.platform !== "android" && b.platform !== "ios") throw new ServiceError("`platform` must be android or ios.");
  return outcome(await registerPushToken(ctx.user.id, token(b.token), b.platform));
});

/** Turn off push for this device (on sign-out). Body: { token } */
export const DELETE = route(async (ctx, req) => {
  const b = await readJson<{ token: string }>(req);
  await removePushToken(ctx.user.id, token(b.token));
  return json({ ok: true });
});
