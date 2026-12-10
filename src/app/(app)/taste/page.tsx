import { requireUser } from "@/lib/supabase/server";
import { getTaste } from "@/server/services/taste";
import { EmptyState } from "@/components/EmptyState";
import { TasteView } from "./TasteView";

export default async function TastePage() {
  const { profile: p, shareable } = await getTaste(await requireUser());

  if (!p) {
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
  return <TasteView p={p} shareable={shareable} />;
}