import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadSendablePeople } from "@/lib/community/server";
import { PageHeader } from "@/components/PageHeader";
import { NewCorpseForm } from "./NewCorpseForm";

export const metadata = { title: "New Exquisite Corpse" };

export default async function NewCorpsePage({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const { with: withId } = await searchParams;
  const { supabase, user } = await requireUser();
  const people = await loadSendablePeople(supabase, user.id);

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Exquisite corpse · New chain"
        title={
          <>
            Start a <span className="text-riso-red">chain</span>
          </>
        }
        standfirst="Ten songs, one at a time. Everyone sees only the song before theirs, then the whole playlist is revealed."
      >
        <Link href="/community/corpse" className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
          ← Back to the games
        </Link>
      </PageHeader>
      <NewCorpseForm people={people} preselect={people.some((p) => p.id === withId) ? withId! : null} />
    </div>
  );
}
