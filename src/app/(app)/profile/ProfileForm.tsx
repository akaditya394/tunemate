"use client";

import { useActionState, useRef, useState } from "react";
import { updateProfile, type ProfileState } from "@/app/actions/profile";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/Art";
import { SubmitButton } from "@/components/SubmitButton";

interface Initial {
  display_name: string;
  avatar_url: string;
  bio: string;
  city: string;
  age: string;
  discoverable: boolean;
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function ProfileForm({ userId, initial }: { userId: string; initial: Initial }) {
  const [state, action] = useActionState<ProfileState | null, FormData>(updateProfile, null);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatar_url);
  const [name, setName] = useState(initial.display_name);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [discoverable, setDiscoverable] = useState(initial.discoverable);
  const [age, setAge] = useState(initial.age);
  // Controlled, so a failed save keeps what was typed (React resets uncontrolled fields after every submit).
  const [bio, setBio] = useState(initial.bio);
  const [city, setCity] = useState(initial.city);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return setUploadError("Use a PNG, JPG, WebP or GIF.");
    if (file.size > MAX_AVATAR_BYTES) return setUploadError("Photos must be under 2 MB.");
    setUploading(true);
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);
    if (error) return setUploadError("Upload failed. Try again.");
    setAvatarUrl(supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl);
  }

  return (
    <form action={action} className="sheet space-y-5 p-5">
      <div className="flex items-center gap-4">
        <Avatar url={avatarUrl || null} name={name || "You"} seed={userId} className="h-24 w-24 text-2xl" />
        <div className="space-y-1">
          <p className="headline text-3xl">{name || "You"}</p>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost btn-sm">
            {uploading ? "Uploading…" : avatarUrl ? "Change photo" : "Add photo"}
          </button>
          {avatarUrl && (
            <button type="button" onClick={() => setAvatarUrl("")} className="ml-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-riso-red">
              Remove
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onFile} />
          {uploadError && <p className="text-xs text-riso-redDark">{uploadError}</p>}
        </div>
        <input type="hidden" name="avatar_url" value={avatarUrl} />
      </div>

      <div>
        <label htmlFor="display_name" className="label">Display name</label>
        <input id="display_name" name="display_name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={50} className="input" />
      </div>
      <div>
        <label htmlFor="bio" className="label">Bio</label>
        <textarea id="bio" name="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="What do you have on repeat?" className="input resize-none" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
      <div>
        <label htmlFor="city" className="label">City (optional)</label>
        <input id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} placeholder="e.g. Mumbai" className="input" />
        <p className="mt-1 text-xs text-ink-muted">Only the city name is shown. We never ask for or show your exact location.</p>
      </div>
      <div>
        <label htmlFor="age" className="label">Age (optional)</label>
        <input
          id="age"
          name="age"
          type="number"
          inputMode="numeric"
          min={18}
          max={100}
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="—"
          className="input"
        />
      </div>
      </div>

      {/* A switch button + hidden field rather than a checkbox: React resets a form's fields after a form
          action, which would flip a controlled checkbox back to its initial state while the label kept the
          new one (and the next save would silently undo the change). */}
      <div className="flex items-start justify-between gap-4 rounded-[3px] border-[1.5px] border-dashed border-ink p-4">
        <span>
          <span id="discoverable-label" className="block font-semibold">{discoverable ? "On the air" : "Off the air"}</span>
          <span id="discoverable-hint" className="block text-[13px] text-ink-muted">
            {discoverable
              ? "Others can find you in Your People. You see your matches too."
              : "Hidden from everyone's matches. People you're already connected with can still chat."}
          </span>
        </span>
        <input type="hidden" name="discoverable" value={discoverable ? "on" : ""} />
        <button
          type="button"
          role="switch"
          aria-checked={discoverable}
          aria-labelledby="discoverable-label"
          aria-describedby="discoverable-hint"
          onClick={() => setDiscoverable((d) => !d)}
          className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-[1.5px] border-ink transition focus-visible:shadow-[0_0_0_4px_#f5d547] focus-visible:outline-none ${discoverable ? "bg-riso-red" : "bg-paper-dark"}`}
        >
          <span
            className={`absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full border-[1.5px] border-ink bg-paper-light transition ${discoverable ? "translate-x-5" : ""}`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div aria-live="polite" className="text-sm">
          {state?.error && <span className="text-riso-redDark">{state.error}</span>}
          {state?.ok && <span className="-rotate-2 inline-block font-hand text-xl font-bold text-riso-green">saved ✓</span>}
        </div>
        <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
      </div>
    </form>
  );
}
