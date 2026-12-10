"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { ServiceError } from "@/server/context";
import * as crate from "@/server/services/playlists";
import type { AddPlaylistsResult } from "@tunemate/core/api/v1";

// Thin wrappers: the logic lives in src/server/services/playlists.ts (shared with /api/v1).

export type AddPlaylistsState = AddPlaylistsResult;

function refreshPages() {
  revalidatePath("/playlists");
  revalidatePath("/taste");
  revalidatePath("/matches");
}

/** Service errors become thrown Errors with the same plain message the old actions used. */
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ServiceError) throw new Error(e.message);
    throw e;
  }
}

export async function addPlaylists(_prev: AddPlaylistsState | null, formData: FormData): Promise<AddPlaylistsState> {
  const ctx = await requireUser();
  const result = await crate.addPlaylists(ctx, String(formData.get("links") ?? ""));
  if (result.results.some((r) => r.ok)) refreshPages();
  return result;
}

export async function setPlaylistHidden(playlistId: string, hidden: boolean) {
  const ctx = await requireUser();
  await run(() => crate.setPlaylistHidden(ctx, playlistId, hidden));
  refreshPages();
  revalidatePath(`/playlists/${playlistId}`);
}

export async function refreshPlaylist(playlistId: string) {
  const ctx = await requireUser();
  try {
    await crate.refreshPlaylist(ctx, playlistId);
  } catch (e) {
    // A playlist that's already gone has nothing to refresh (as before).
    if (e instanceof ServiceError && e.code === "not_found") return;
    throw e instanceof ServiceError ? new Error(e.message) : e;
  }
  refreshPages();
  revalidatePath(`/playlists/${playlistId}`);
}

export async function removePlaylist(playlistId: string) {
  const ctx = await requireUser();
  try {
    await crate.removePlaylist(ctx, playlistId);
  } catch (e) {
    // Already removed (a double click, or another tab): the result is the same, so carry on.
    if (!(e instanceof ServiceError && e.code === "not_found")) throw e instanceof ServiceError ? new Error(e.message) : e;
  }
  refreshPages();
  redirect("/playlists");
}
