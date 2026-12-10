/**
 * Deleting an account, shared by the profile page and DELETE /api/v1/me.
 *
 * Removing the auth user cascades through the database: the profile and everything that hangs off it
 * (playlists, taste, matches, connections and their messages, mixtapes, posts, votes, reports filed,
 * push tokens, music-service tokens). Rows other people own that only point at the member (a challenge
 * they created, a weekly issue they edited) keep the row and lose the name. Avatar files live in
 * storage, outside the database, so they are removed first.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { ServiceError, type Ctx } from "../context";

/** What the member types to confirm, so a stray tap or a replayed request can't delete an account. */
export const DELETE_CONFIRMATION = "DELETE";

export async function deleteAccount({ user }: Ctx, confirmation: string): Promise<void> {
  if (confirmation.trim().toUpperCase() !== DELETE_CONFIRMATION) {
    throw new ServiceError(`Type ${DELETE_CONFIRMATION} to confirm.`);
  }
  const admin = createAdminClient();

  const bucket = admin.storage.from("avatars");
  const { data: files } = await bucket.list(user.id, { limit: 1000 });
  if (files?.length) {
    const { error } = await bucket.remove(files.map((f) => `${user.id}/${f.name}`));
    if (error) throw new ServiceError("Couldn't delete your account. Try again in a minute.", 500, "server_error");
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) throw new ServiceError("Couldn't delete your account. Try again in a minute.", 500, "server_error");
}
