import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { finishYouTubeConnect, isAppState, readAppState, youtubeRedirectUri } from "@/lib/youtube/oauth";
import { redirectTo } from "@/lib/redirect";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const state = params.get("state");

  // Started in the Android app: hand Google's answer back to it untouched. The app finishes the connection
  // with its own session (/api/v1/music/youtube/complete), where the state is checked against that member.
  if (isAppState(state)) {
    const app = readAppState(state);
    if (!app) return redirectTo(request, "/playlists?music=youtube-error");
    const back = new URL(app.returnTo);
    if (params.get("error")) back.searchParams.set("error", "cancelled");
    else {
      back.searchParams.set("code", params.get("code") ?? "");
      back.searchParams.set("state", state);
    }
    return NextResponse.redirect(back.toString());
  }

  const expected = request.cookies.get("tm_yt_state")?.value;
  const back = (status: string) => {
    const res = redirectTo(request, `/playlists?music=${status}`);
    res.cookies.delete({ name: "tm_yt_state", path: "/api/music/youtube" });
    return res;
  };

  // User pressed "Cancel" on Google's screen.
  if (params.get("error")) return back("youtube-cancelled");
  const code = params.get("code");
  if (!code || !state || !expected || state !== expected) return back("youtube-error");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login");

  try {
    const status = await finishYouTubeConnect(user.id, code, youtubeRedirectUri(request.nextUrl.origin));
    return back(status === "connected" ? "youtube-connected" : "youtube-no-scope");
  } catch (e) {
    console.error("youtube oauth callback failed", e);
    return back("youtube-error");
  }
}
