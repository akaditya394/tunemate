import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getSendable } from "@/server/services/mixtapes";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { NewCorpseForm } from "./NewCorpseForm";

export const metadata = { title: "New Exquisite Corpse" };

export default async function NewCorpsePage({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const { with: withId } = await searchParams;
  const people = await getSendable(await requireUser());

  return (
    <div className="space-y-8 animate-fade-up">
      <DiscoverHeader page="corpse"
        lines={["Start","a chain"]}
        standfirst="Ten songs, one at a time. Everyone sees only the song before theirs, then the whole playlist is revealed."
      >
        <Link href="/community/corpse" className="mt-1 inline-block py-2 text-[15px] text-ink-muted hover:text-accent">
          Back to the games
        </Link>
      </DiscoverHeader>
      <NewCorpseForm people={people} preselect={people.some((p) => p.id === withId) ? withId! : null} />
    </div>
  );
}
