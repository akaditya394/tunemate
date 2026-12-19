"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { ServiceError } from "@/server/context";
import * as crate from "@/server/services/playlists";
import type { AddPlaylistsResult, AddSongListResult } from "@tunemate/core/api/v1";

// Thin wrappers: the logic lives in src/server/services/playlists.ts (shared with /api/v1).

export type AddPlaylistsState = AddPlaylistsResult;

function refreshPages() {
  revalidatePath("/playlists");
  revalidatePath("/taste");
  revalidatePath("/matches");
}

/** What the playlist buttons get back. Errors are returned, not thrown: in production Next.js replaces a thrown
 *  server-action message with a generic one, so the member would never see why it failed. */
export type PlaylistActionResult = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<unknown>): Promise<PlaylistActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    if (e instanceof ServiceError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function addPlaylists(_prev: AddPlaylistsState | null, formData: FormData): Promise<AddPlaylistsState> {
  const ctx = await requireUser();
  const result = await crate.addPlaylists(ctx, String(formData.get("links") ?? ""));
  if (result.results.some((r) => r.ok)) refreshPages();
  return result;
}

export type AddSongsState = ({ ok: true } & AddSongListResult) | { ok: false; error: string };

export async function addSongList(_prev: AddSongsState | null, formData: FormData): Promise<AddSongsState> {
  const ctx = await requireUser();
  try {
    const r = await crate.addSongList(ctx, { title: String(formData.get("title") ?? ""), songs: String(formData.get("songs") ?? "") });
    refreshPages();
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof ServiceError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function setPlaylistHidden(playlistId: string, hidden: boolean): Promise<PlaylistActionResult> {
  const ctx = await requireUser();
  const r = await run(() => crate.setPlaylistHidden(ctx, playlistId, hidden));
  if (r.ok) {
    refreshPages();
    revalidatePath(`/playlists/${playlistId}`);
  }
  return r;
}

export async function refreshPlaylist(playlistId: string): Promise<PlaylistActionResult> {
  const ctx = await requireUser();
  const r = await run(() => crate.refreshPlaylist(ctx, playlistId));
  if (r.ok) {
    refreshPages();
    revalidatePath(`/playlists/${playlistId}`);
  }
  return r;
}

export async function removePlaylist(playlistId: string) {
  const ctx = await requireUser();
  try {
    await crate.removePlaylist(ctx, playlistId);
  } catch (e) {
    // Already removed (a double click, or another tab): the result is the same, so carry on.
    if (!(e instanceof ServiceError && e.code === "not_found")) {
      if (e instanceof ServiceError) return { ok: false, error: e.message } satisfies PlaylistActionResult;
      throw e;
    }
  }
  refreshPages();
  redirect("/playlists");
}
