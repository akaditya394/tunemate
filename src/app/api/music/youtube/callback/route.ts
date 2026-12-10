import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { saveAccount } from "@/lib/music/accounts";
import { exchangeYouTubeCode, YOUTUBE_SCOPE, youtubeChannelName, youtubeRedirectUri } from "@/lib/youtube/oauth";
import { redirectTo } from "@/lib/redirect";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = request.cookies.get("tm_yt_state")?.value;
  const back = (status: string) => {
    const res = redirectTo(request, `/playlists?music=${status}`);
    res.cookies.delete({ name: "tm_yt_state", path: "/api/music/youtube" });
    return res;
  };

  // User pressed "Cancel" on Google's screen.
  if (params.get("error")) return back("youtube-cancelled");
  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state || !expected || state !== expected) return back("youtube-error");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login");

  try {
    const t = await exchangeYouTubeCode(code, youtubeRedirectUri(request.nextUrl.origin));
    // Google lets people untick scopes; without read access there's nothing to do.
    if (t.scope && !t.scope.split(" ").includes(YOUTUBE_SCOPE)) return back("youtube-no-scope");
    const label = await youtubeChannelName(t.access_token);
    await saveAccount(
      user.id,
      "youtube",
      { accessToken: t.access_token, refreshToken: t.refresh_token ?? null },
      { expiresAt: new Date(Date.now() + t.expires_in * 1000), scope: t.scope ?? YOUTUBE_SCOPE, accountLabel: label },
    );
    return back("youtube-connected");
  } catch (e) {
    console.error("youtube oauth callback failed", e);
    return back("youtube-error");
  }
}
