/**
 * Input rules shared by the server (which enforces them) and the app (which checks them before sending,
 * so people see the same message instantly). The server is always the authority.
 */
import type { ProfileInput } from "./v1";

export const MAX_PLAYLISTS = 25;
export const MAX_LINKS_PER_SUBMIT = 5;

/** Pull link-like tokens out of pasted text, so stray words around a link don't each become an error. */
export function extractPlaylistLinks(raw: string): string[] {
  return [
    ...new Set(
      raw
        .trim()
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => /^https?:\/\//i.test(s) || /^[\w-]+(\.[\w-]+)+\//.test(s)),
    ),
  ];
}

/** Error message for a paste that can't be submitted, or null when it's fine. */
export function checkPlaylistPaste(raw: string, existingCount: number): string | null {
  const links = extractPlaylistLinks(raw);
  if (!raw.trim()) return "Paste at least one playlist link.";
  if (!links.length) return "That doesn't look like a playlist link. Copy the link from the Share menu.";
  if (links.length > MAX_LINKS_PER_SUBMIT) return `Add up to ${MAX_LINKS_PER_SUBMIT} links at a time.`;
  if (existingCount + links.length > MAX_PLAYLISTS) return `You can have up to ${MAX_PLAYLISTS} playlists.`;
  return null;
}

export type ProfileCheck = { ok: true; value: Required<ProfileInput> } | { ok: false; error: string };

/** Normalise and validate profile fields. `avatarPrefix` is the only storage URL avatars may come from. */
export function checkProfile(input: Partial<ProfileInput>, avatarPrefix: string): ProfileCheck {
  const display_name = String(input.display_name ?? "").trim();
  const bio = String(input.bio ?? "").trim();
  const city = String(input.city ?? "").trim();
  const avatar_url = String(input.avatar_url ?? "").trim();
  const age = input.age === null || input.age === undefined || (input.age as unknown) === "" ? null : Number(input.age);

  if (age !== null && (!Number.isInteger(age) || age < 18 || age > 100)) return { ok: false, error: "Age must be a whole number from 18 to 100, or left empty." };
  if (!display_name || display_name.length > 50) return { ok: false, error: "Display name must be 1–50 characters." };
  if (bio.length > 280) return { ok: false, error: "Bio must be 280 characters or less." };
  if (city.length > 60) return { ok: false, error: "City must be 60 characters or less." };
  if (avatar_url && !avatar_url.startsWith(avatarPrefix)) return { ok: false, error: "Invalid photo." };

  return {
    ok: true,
    value: { display_name, bio: bio || null, city: city || null, age, avatar_url: avatar_url || null, discoverable: Boolean(input.discoverable) },
  };
}
