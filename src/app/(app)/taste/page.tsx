import { requireUser } from "@/lib/supabase/server";
import { getTaste } from "@/server/services/taste";
import { EmptyState } from "@/components/EmptyState";
import { TasteView } from "./TasteView";

export default async function TastePage() {
  const { profile: p, shareable } = await getTaste(await requireUser());

  if (!p) {
    return (
      <EmptyState
        title="No songs yet"
        body="Add a playlist or two and we'll work out your top artists, genres, eras and vibe."
        href="/playlists"
        cta="Add a playlist"
      />
    );
  }
  return <TasteView p={p} shareable={shareable} />;
}