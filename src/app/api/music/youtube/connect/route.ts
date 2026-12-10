import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { youtubeAccountsAvailable } from "@/lib/music/accounts";
import { youtubeAuthorizeUrl, youtubeRedirectUri } from "@/lib/youtube/oauth";
import { redirectTo } from "@/lib/redirect";

/** Starts Google OAuth (youtube.readonly) so we can list and import the user's own playlists. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login");
  if (!youtubeAccountsAvailable()) return redirectTo(request, "/playlists?music=youtube-unavailable");

  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(youtubeAuthorizeUrl(state, youtubeRedirectUri(request.nextUrl.origin)));
  res.cookies.set("tm_yt_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/api/music/youtube",
    maxAge: 600,
  });
  return res;
}
