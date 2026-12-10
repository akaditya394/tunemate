/**
 * /api/v1 plumbing: bearer-token auth and JSON responses for the Android app.
 *
 * The app sends the user's Supabase access token; we build a client that acts as that user, so the
 * same RLS policies that protect the website protect the API. No cookies are read, so these routes
 * can't be driven cross-site from a browser (CSRF), and no CORS headers are sent (native apps need none).
 */
import { createClient } from "@supabase/supabase-js";
import type { ApiError } from "@tunemate/core/api/v1";
import { ServiceError, type Ctx } from "./context";

export function bearerToken(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  // The auth scheme is case-insensitive (RFC 7235); the token is a JWT (base64url segments).
  const m = /^Bearer\s+([A-Za-z0-9._-]+)$/i.exec(h.trim());
  return m ? m[1] : null;
}

export async function apiContext(req: Request): Promise<Ctx> {
  const token = bearerToken(req);
  if (!token) throw new ServiceError("Sign in to continue.", 401, "unauthorized");
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user) throw new ServiceError("Your session has expired. Sign in again.", 401, "unauthorized");
  return { supabase, user };
}

export function json<T>(body: T, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** A service outcome as a response: 200 with the body when ok, else 400 with the member-facing message. */
export function outcome<T extends { ok: boolean; error?: string }>(r: T): Response {
  return r.ok ? json(r) : json<ApiError>({ error: r.error ?? "That didn't work.", code: "rejected" }, 400);
}

/** Read a JSON body, or fail with a 400 the app can show. */
export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Partial<T>;
  } catch {
    // fall through
  }
  throw new ServiceError("Request body must be a JSON object.", 400, "invalid_input");
}

/**
 * Wrap a route handler: authenticate, run, and turn failures into `{ error, code }` with the right
 * status. Unexpected errors are logged and reported generically (no internals leak to clients).
 */
export function route<P = Record<string, string>>(fn: (ctx: Ctx, req: Request, params: P) => Promise<Response>) {
  return async (req: Request, { params }: { params: Promise<P> }): Promise<Response> => {
    try {
      const ctx = await apiContext(req);
      return await fn(ctx, req, await params);
    } catch (e) {
      if (e instanceof ServiceError) return json<ApiError>({ error: e.message, code: e.code }, e.status);
      console.error("api/v1 error", req.method, new URL(req.url).pathname, e);
      return json<ApiError>({ error: "Something went wrong. Try again.", code: "server_error" }, 500);
    }
  };
}
