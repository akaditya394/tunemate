import { readJson, route } from "@/server/api";
import { ServiceError } from "@/server/context";
import { finishYouTubeConnect, readAppState, youtubeRedirectUri } from "@/lib/youtube/oauth";

export const dynamic = "force-dynamic";

/** Finishes a connection the app started: the state must name the member making this request. */
export const POST = route(async (ctx, req) => {
  const { code, state } = await readJson<{ code: string; state: string }>(req);
  if (typeof code !== "string" || !code || typeof state !== "string") throw new ServiceError("Google didn't send everything back. Try connecting again.");
  const app = readAppState(state);
  if (!app || app.userId !== ctx.user.id) throw new ServiceError("That sign-in link expired or wasn't yours. Try connecting again.", 400, "bad_state");
  try {
    const status = await finishYouTubeConnect(ctx.user.id, code, youtubeRedirectUri(new URL(req.url).origin));
    if (status === "no-scope") throw new ServiceError("TuneMate needs permission to see your YouTube playlists. Connect again and leave that box ticked.", 400, "no_scope");
  } catch (e) {
    if (e instanceof ServiceError) throw e;
    console.error("youtube app connect failed", e);
    throw new ServiceError("Google didn't accept that sign-in. Try connecting again.", 400, "exchange_failed");
  }
  return new Response(null, { status: 204 });
});
