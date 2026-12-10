import { json, route } from "@/server/api";
import { getHub } from "@/server/services/feeds";

export const dynamic = "force-dynamic";

/** The community hub: what's waiting in each corner. */
export const GET = route(async (ctx) => json(await getHub(ctx)));
