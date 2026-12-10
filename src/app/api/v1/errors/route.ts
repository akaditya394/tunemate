/**
 * POST /api/v1/errors: the website and the app report crashes here. Works signed out (a crash on the
 * sign-in screen still matters), so it is rate limited per person or per IP address.
 */
import { apiContext, json } from "@/server/api";
import { createClient } from "@/lib/supabase/server";
import { overLimit } from "@/server/rate-limit";
import { recordError, type ErrorPlatform } from "@/server/errors";

export const dynamic = "force-dynamic";

const PLATFORMS: ErrorPlatform[] = ["web", "android", "ios"];

async function whoIsAsking(req: Request): Promise<string | null> {
  if (req.headers.get("authorization")) return (await apiContext(req).catch(() => null))?.user.id ?? null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function POST(req: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Request body must be a JSON object.", code: "invalid_input" }, 400);
  }
  const platform = body?.platform as ErrorPlatform;
  if (!PLATFORMS.includes(platform) || typeof body.message !== "string" || !body.message) {
    return json({ error: "`platform` and `message` are required.", code: "invalid_input" }, 400);
  }
  const userId = await whoIsAsking(req);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (await overLimit(userId ?? `ip:${ip}`, "errorReport")) return json({ ok: false }, 429);

  await recordError({
    platform,
    message: body.message,
    stack: typeof body.stack === "string" ? body.stack : null,
    where: typeof body.where === "string" ? body.where : null,
    appVersion: typeof body.appVersion === "string" ? body.appVersion : null,
    userId,
  });
  return json({ ok: true });
}
