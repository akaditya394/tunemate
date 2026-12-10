import { NextResponse, type NextRequest } from "next/server";
import { redirectTo } from "@/lib/redirect";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { spotifyAuthorizeUrl } from "@/lib/spotify/tokens";

/** Starts the Spotify Authorization Code flow so we can read the user's own playlists. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login");
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_REDIRECT_URI) {
    return redirectTo(request, "/playlists?spotify=not-configured");
  }

  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(spotifyAuthorizeUrl(state));
  res.cookies.set("tm_spotify_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/api/spotify",
    maxAge: 600,
  });
  return res;
}
