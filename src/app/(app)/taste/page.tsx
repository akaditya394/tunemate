import { requireUser } from "@/lib/supabase/server";
import type { TasteProfile } from "@tunemate/core/taste/profile";
import { EmptyState } from "@/components/EmptyState";
import { TasteView } from "./TasteView";

export default async function TastePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("taste_profiles").select("profile, public_profile, updated_at").eq("user_id", user.id).maybeSingle();
  const p = data?.profile as TasteProfile | undefined;

  if (!p || p.trackCount === 0) {
    return (
      <EmptyState
        title="No liner notes yet"
        body="Add a playlist or two and we'll write up your top artists, genres, eras and vibe."
        href="/playlists"
        cta="Add a playlist"
        scribble="notes: TBD"
      />
    );
  }
  const shareable = Boolean((data?.public_profile as TasteProfile | undefined)?.trackCount);
  return <TasteView p={p} shareable={shareable} />;
}