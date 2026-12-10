import { json, route } from "@/server/api";
import { getBinKept } from "@/server/services/bin-reads";

export const dynamic = "force-dynamic";

/** Songs you saved or marked interesting. */
export const GET = route(async (ctx) => json(await getBinKept(ctx)));
