import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { redirectTo } from "@/lib/redirect";

/** Members-only sections: signed-out visitors are sent to /login. Everything else is public or a real 404. */
const MEMBER_PATHS = ["/matches", "/community", "/playlists", "/taste", "/connections", "/chat", "/profile", "/u"];

/**
 * Development only: let the Android app's web preview (Expo on port 8081) call /api/v1 from the browser.
 * Production sends no CORS headers: the native app doesn't need them (see src/server/api.ts).
 */
const DEV_APP_ORIGINS = new Set(["http://localhost:8081", "http://127.0.0.1:8081"]);
function devCors(request: NextRequest): Record<string, string> | null {
  if (process.env.NODE_ENV !== "development" || !request.nextUrl.pathname.startsWith("/api/v1/")) return null;
  const origin = request.headers.get("origin");
  if (!origin || !DEV_APP_ORIGINS.has(origin)) return null;
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    Vary: "Origin",
  };
}

export async function middleware(request: NextRequest) {
  const cors = devCors(request);
  if (cors && request.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: cors });
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Refreshes the session cookie if needed. Do not remove.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const membersOnly = MEMBER_PATHS.some((p) => path === p || path.startsWith(p + "/"));
  if (!user && membersOnly) return withCookies(redirectTo(request, "/login"), response);
  if (user && (path === "/login" || path === "/")) return withCookies(redirectTo(request, "/matches"), response);
  // Set last: a session refresh above may have replaced `response`.
  if (cors) for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
  return response;
}

/** Keep any refreshed session cookies when we answer with a redirect instead. */
function withCookies(target: NextResponse, from: NextResponse) {
  from.cookies.getAll().forEach((c) => target.cookies.set(c));
  return target;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
