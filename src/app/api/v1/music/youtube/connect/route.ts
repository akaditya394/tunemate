import { json, readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { youtubeAccountsAvailable } from "@/lib/music/accounts";
import { isAllowedAppReturn, signAppState, youtubeAuthorizeUrl, youtubeRedirectUri } from "@/lib/youtube/oauth";
import type { ConnectStart } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";

/** The Google sign-in address for the app to open. `returnTo` is the app link Google's answer is forwarded to. */
export const POST = route(async (ctx, req) => {
  if (!youtubeAccountsAvailable()) throw new ServiceError("Connecting YouTube Music isn't switched on yet.", 503, "unavailable");
  const { returnTo } = await readJson<{ returnTo: string }>(req);
  if (typeof returnTo !== "string" || !isAllowedAppReturn(returnTo)) throw new ServiceError("That return address isn't allowed.");
  const state = signAppState(ctx.user.id, returnTo);
  return json<ConnectStart>({ url: youtubeAuthorizeUrl(state, youtubeRedirectUri(new URL(req.url).origin)) });
});
