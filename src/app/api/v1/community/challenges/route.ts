import { body, json, outcome, readJson, route } from "@/server/api";
import { getChallenges } from "@/server/services/feeds";
import { createChallenge } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Open, upcoming and past 5-song challenges. */
export const GET = route(async (ctx) => json(await getChallenges(ctx)));

/** Admins: schedule a challenge. Body: { title, description?, startsAt, days } */
export const POST = route(async (ctx, req) => {
  const b = await readJson<{ title: string; description?: string; startsAt: string; days: number }>(req);
  return outcome(
    await createChallenge(ctx, { title: body.str(b.title, "title"), description: body.str(b.description, "description", true), startsAt: body.str(b.startsAt, "startsAt"), days: body.num(b.days, "days") }),
  );
});
