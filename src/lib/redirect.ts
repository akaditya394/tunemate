import { NextResponse, type NextRequest } from "next/server";

/** True for a same-site absolute path ("/x"), false for "//host", "/\host" or anything else. */
export function isSafePath(path: string | null | undefined): path is string {
  return !!path && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\");
}

/**
 * Redirect to a same-site path on the host the browser actually used. request.url / nextUrl can report
 * "localhost" when the dev server is opened at 127.0.0.1, and since cookies are per host, redirecting
 * there silently drops the session.
 */
export function redirectTo(request: NextRequest | Request, path: string, status: 303 | 307 = 307): NextResponse {
  if (!isSafePath(path)) path = "/";
  const fallback = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? fallback.host;
  const proto = request.headers.get("x-forwarded-proto") ?? fallback.protocol.replace(":", "");
  return NextResponse.redirect(new URL(path, `${proto}://${host}`), status);
}
