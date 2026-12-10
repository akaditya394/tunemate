import { json, route } from "@/server/api";
import { getPeople } from "@/server/services/people";
import { parseMatchSort } from "@tunemate/core/api/people";

export const dynamic = "force-dynamic";

/** The matches front page: desk, twin, today's discoveries and everyone ranked. */
export const GET = route(async (ctx, req) => json(await getPeople(ctx, parseMatchSort(new URL(req.url).searchParams.get("sort")))));
