import { outcome, route } from "@/server/api";
import { searchLibrary } from "@/server/services/community";

export const dynamic = "force-dynamic";

/** Search the songs in your own playlists (the song picker). ?q= */
export const GET = route(async (ctx, req) => outcome(await searchLibrary(ctx, new URL(req.url).searchParams.get("q") ?? "")));
