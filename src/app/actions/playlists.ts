"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { importPlaylistFromUrl, importAccountPlaylist } from "@/lib/music/ingest";
import { ProviderError } from "@tunemate/core/music/types";
import { recomputeForUser } from "@/lib/matching";
import { assertUuid } from "@tunemate/core/validate";

const MAX_PLAYLISTS = 25;
const MAX_LINKS_PER_SUBMIT = 5;

export interface AddPlaylistsState {
  error?: string;
  results: { url: string; ok: boolean; message?: string; playlistId?: string }[];
  needsSpotifyAuth?: boolean;
}

function refreshPages() {
  revalidatePath("/playlists");
  revalidatePath("/taste");
  revalidatePath("/matches");
}

export async function addPlaylists(_prev: AddPlaylistsState | null, formData: FormData): Promise<AddPlaylistsState> {
  const { supabase, user } = await requireUser();
  const raw = String(formData.get("links") ?? "").trim();
  // Keep only link-like tokens, so stray words around a pasted link don't each become an error.
  const links = [
    ...new Set(
      raw
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => /^https?:\/\//i.test(s) || /^[\w-]+(\.[\w-]+)+\//.test(s)),
    ),
  ];
  if (!raw) return { error: "Paste at least one playlist link.", results: [] };
  if (!links.length) return { error: "That doesn't look like a playlist link. Copy the link from the Share menu.", results: [] };
  if (links.length > MAX_LINKS_PER_SUBMIT) {
    return { error: `Add up to ${MAX_LINKS_PER_SUBMIT} links at a time.`, results: [] };
  }

  const { count } = await supabase.from("playlists").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) + links.length > MAX_PLAYLISTS) {
    return { error: `You can have up to ${MAX_PLAYLISTS} playlists.`, results: [] };
  }

  const results: AddPlaylistsState["results"] = [];
  let needsSpotifyAuth = false;
  for (const url of links) {
    try {
      const playlistId = await importPlaylistFromUrl(user.id, url);
      results.push({ url, ok: true, playlistId });
    } catch (e) {
      if (e instanceof ProviderError) {
        if (e.code === "NEEDS_USER_AUTH") needsSpotifyAuth = true;
        results.push({ url, ok: false, message: e.message });
      } else {
        console.error("playlist import failed", e);
        results.push({ url, ok: false, message: "Something went wrong importing this playlist. Try again." });
      }
    }
  }

  if (results.some((r) => r.ok)) {
    await recomputeForUser(user.id);
    refreshPages();
  }
  return { results, needsSpotifyAuth };
}

export async function setPlaylistHidden(playlistId: string, hidden: boolean) {
  assertUuid(playlistId);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("playlists").update({ hidden }).eq("id", playlistId).eq("user_id", user.id);
  if (error) throw new Error("Couldn't update the playlist.");
  await recomputeForUser(user.id);
  refreshPages();
  revalidatePath(`/playlists/${playlistId}`);
}

export async function refreshPlaylist(playlistId: string) {
  assertUuid(playlistId);
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("playlists")
    .select("url, platform, external_id, source")
    .eq("id", playlistId)
    .eq("user_id", user.id)
    .single();
  if (!data || data.platform === "demo") return;
  if (data.source === "account" && data.platform === "youtube") {
    await importAccountPlaylist(user.id, data.platform, data.external_id);
  } else {
    await importPlaylistFromUrl(user.id, data.url);
  }
  await recomputeForUser(user.id);
  refreshPages();
  revalidatePath(`/playlists/${playlistId}`);
}

export async function removePlaylist(playlistId: string) {
  assertUuid(playlistId);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("playlists").delete().eq("id", playlistId).eq("user_id", user.id);
  if (error) throw new Error("Couldn't remove the playlist.");
  await recomputeForUser(user.id);
  refreshPages();
  redirect("/playlists");
}
