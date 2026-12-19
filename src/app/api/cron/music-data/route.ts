import { timingSafeEqual } from "node:crypto";
import { keepYouTubeDataFresh } from "@/lib/music/freshness";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily job (vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`; without the secret set, nobody can run it. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  const result = await keepYouTubeDataFresh();
  console.log("music data refresh", result);
  return Response.json(result);
}
