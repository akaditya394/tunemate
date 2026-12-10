/**
 * Error reports in our own table (public.client_errors, migration 0008): crashes from the website and the
 * app, and unexpected server failures. Read them in Supabase (Table editor → client_errors).
 * Recording never throws: a broken error reporter mustn't break the request that hit an error.
 */
import { createAdminClient } from "@/lib/supabase/admin";

export type ErrorPlatform = "web" | "android" | "ios" | "server";

export interface ErrorReport {
  platform: ErrorPlatform;
  message: string;
  stack?: string | null;
  where?: string | null;
  appVersion?: string | null;
  userId?: string | null;
}

const clip = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);

export async function recordError(r: ErrorReport): Promise<void> {
  try {
    await createAdminClient()
      .from("client_errors")
      .insert({
        platform: r.platform,
        message: clip(r.message, 1000) ?? "Unknown error",
        stack: clip(r.stack, 8000),
        where_: clip(r.where, 300),
        app_version: clip(r.appVersion, 100),
        user_id: r.userId ?? null,
      });
  } catch {
    // Nothing else to do: the original error is still logged by the caller.
  }
}
