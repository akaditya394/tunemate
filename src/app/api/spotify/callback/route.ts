import type { NextRequest } from "next/server";
import { redirectTo } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";
import { exchangeCodeAndStore } from "@/lib/spotify/tokens";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const state = params.get("state");
  const code = params.get("code");
  const expected = request.cookies.get("tm_spotify_state")?.value;
  const back = (status: string) => {
    const res = redirectTo(request, `/playlists?spotify=${status}`);
    res.cookies.delete({ name: "tm_spotify_state", path: "/api/spotify" });
    return res;
  };

  if (!code || !state || !expected || state !== expected) return back("error");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login");

  try {
    await exchangeCodeAndStore(user.id, code);
    return back("connected");
  } catch (e) {
    console.error("spotify callback failed", e);
    return back("error");
  }
}
