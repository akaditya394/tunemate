/**
 * Typed client for the website's /api/v1. Every request carries the member's Supabase access token, so the
 * server applies the same row-level security as the website. Contracts come from @tunemate/core/api.
 */
import type { ApiError as ApiErrorBody } from "@tunemate/core/api/v1";
import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function token(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function send(method: Method, path: string, body: unknown, bearer: string | null): Promise<Response> {
  return fetch(`${env.apiUrl}/api/v1${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function api<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await send(method, path, body, await token());
    if (res.status === 401) {
      // The access token may have expired while the app slept: refresh once, then give up and sign out.
      const { data } = await supabase.auth.refreshSession();
      if (!data.session) {
        await supabase.auth.signOut({ scope: "local" });
        throw new ApiError("Your session has expired. Sign in again.", 401, "unauthorized");
      }
      res = await send(method, path, body, data.session.access_token);
    }
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("Can't reach TuneMate. Check your connection and try again.", 0, "network");
  }
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON (a proxy error page, say): fall through to the generic message.
  }
  if (!res.ok) {
    const err = parsed as Partial<ApiErrorBody> | null;
    throw new ApiError(err?.error ?? "Something went wrong on our side. Try again in a moment.", res.status, err?.code);
  }
  return parsed as T;
}

export const get = <T>(path: string) => api<T>("GET", path);
