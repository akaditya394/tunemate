/**
 * Flood control for writes, shared by the website and /api/v1 (services call it, so both are covered).
 *
 * Counts live in Postgres (public.rate_hit, migration 0008), because serverless instances don't share
 * memory. Limits are generous for a person and tight for a script. If the counter can't be reached the
 * write goes ahead: a database hiccup shouldn't stop people chatting.
 */
import { createAdminClient } from "@/lib/supabase/admin";

type Rule = { max: number; seconds: number };

export const LIMITS = {
  message: [{ max: 30, seconds: 60 }, { max: 600, seconds: 86_400 }],
  connect: [{ max: 30, seconds: 3600 }, { max: 100, seconds: 86_400 }],
  report: [{ max: 10, seconds: 3600 }],
  // A big crate imports a few playlists per request (see core/music/batch-import): 50 playlists is 17 requests.
  import: [{ max: 40, seconds: 3600 }],
  mixtape: [{ max: 10, seconds: 3600 }],
  post: [{ max: 20, seconds: 600 }],
  react: [{ max: 120, seconds: 60 }],
  corpse: [{ max: 10, seconds: 3600 }],
  pushToken: [{ max: 20, seconds: 3600 }],
  errorReport: [{ max: 60, seconds: 3600 }],
} satisfies Record<string, Rule[]>;

export type LimitedAction = keyof typeof LIMITS;

const MESSAGE = "You're going a bit fast. Take a breather and try again a little later.";

/** Counts one `action` by `who` (a user id, or an IP for signed-out calls). Returns a message to show when over the limit. */
export async function overLimit(who: string, action: LimitedAction): Promise<string | null> {
  const admin = createAdminClient();
  for (const rule of LIMITS[action] as Rule[]) {
    const { data, error } = await admin.rpc("rate_hit", { p_key: `${action}:${who}`, p_window_seconds: rule.seconds, p_max: rule.max });
    if (error) return null;
    if (data === false) return MESSAGE;
  }
  return null;
}
