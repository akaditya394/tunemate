import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { loadSendablePeople } from "@/lib/community/server";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { MixtapeBuilder } from "./MixtapeBuilder";

export default async function NewMixtapePage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const { to } = await searchParams;
  const { supabase, user } = await requireUser();
  // Who you can send to: your matches and your accepted connections.
  const recipients = await loadSendablePeople(supabase, user.id);

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Mixtape exchange · New tape"
        title={
          <>
            Press <span className="text-riso-red">record</span>
          </>
        }
        standfirst="Pick 5 to 10 songs from your playlists, put them in order and write the liner note."
      >
        <Link href="/community/mixtapes" className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
          ← Back to mixtapes
        </Link>
      </PageHeader>
      {recipients.length ? (
        <MixtapeBuilder recipients={recipients} preselect={recipients.some((r) => r.id === to) ? to! : null} />
      ) : (
        <EmptyState title="Nobody to send to yet" body="Mixtapes go to your matches and connections. Once you have some, you can make them a tape." href="/matches" cta="Find your people" />
      )}
    </div>
  );
}
