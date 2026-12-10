/** Dusty Bins reads, shared by the website and /api/v1. Writes (mark, reveal owners) live in ./bins. */
import { binStatus, ensureBinsFresh, loadBin, parseFilters } from "@/lib/bins/server";
import type { BinDig, BinKept } from "@tunemate/core/api/community";
import type { Ctx } from "../context";

/** The viewer's dig: rare songs that aren't theirs, matching the filters (query-string names, see BIN_FILTER_PARAMS). */
export async function getBinDig({ user }: Ctx, query: Record<string, string | string[] | undefined>): Promise<BinDig> {
  const filters = parseFilters(query);
  let stale = false;
  try {
    await ensureBinsFresh();
  } catch (e) {
    console.error("dusty bins rebuild failed", e);
    stale = true;
  }
  const [{ tracks, facets, total }, status] = await Promise.all([loadBin(user.id, filters), binStatus()]);
  return {
    filters,
    tracks,
    facets: { ...facets, categories: Object.fromEntries(facets.categories) },
    total,
    poolUsers: status.pool_users,
    stale,
  };
}

/** Songs the viewer saved or marked interesting, newest first. */
export async function getBinKept({ supabase, user }: Ctx): Promise<BinKept> {
  const { data } = await supabase
    .from("bin_history")
    .select("track_key, title, artist, art_url, url, saved, interesting, acted_at")
    .eq("user_id", user.id)
    .or("saved.eq.true,interesting.eq.true")
    .order("acted_at", { ascending: false })
    .limit(200)
    .returns<BinKept["songs"]>();
  return { songs: data ?? [] };
}
