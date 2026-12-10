import { json, route } from "@/server/api";
import { getBinDig } from "@/server/services/bin-reads";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Dig: rare songs that aren't yours. Filters: ?bin=&genre=&decade=&lang=&artist=&rarity= */
export const GET = route(async (ctx, req) => json(await getBinDig(ctx, Object.fromEntries(new URL(req.url).searchParams))));
