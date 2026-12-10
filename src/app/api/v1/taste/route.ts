import { json, route } from "@/server/api";
import { getTaste } from "@/server/services/taste";
import type { Taste } from "@tunemate/core/api/v1";

export const dynamic = "force-dynamic";

/** Musical DNA for the signed-in member (`profile: null` until a playlist is analysed). */
export const GET = route(async (ctx) => json<Taste>(await getTaste(ctx)));
