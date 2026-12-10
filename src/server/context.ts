import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Who is asking, and a Supabase client acting as them (RLS applies). Services take this instead of
 * reading cookies or headers, so the same function serves web pages, server actions and /api/v1.
 */
export interface Ctx {
  supabase: SupabaseClient;
  user: User;
}

/** A failure the caller should show to the person, with the HTTP status the API should use. */
export class ServiceError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code = "invalid_input",
  ) {
    super(message);
  }
}
