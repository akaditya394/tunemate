import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getSendable } from "@/server/services/mixtapes";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { MixtapeBuilder } from "./MixtapeBuilder";

export default async function NewMixtapePage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const { to } = await searchParams;
  // Who you can send to: your matches and your accepted connections.
  const recipients = await getSendable(await requireUser());

  return (
    <div className="space-y-8 animate-fade-up">
      <DiscoverHeader page="mixtapes"
        lines={["Make a","mixtape"]}
        standfirst="Pick 5 to 10 songs from your playlists, put them in order and write a note."
      >
        <Link href="/community/mixtapes" className="link py-2">
          Back to mixtapes
        </Link>
      </DiscoverHeader>
      {recipients.length ? (
        <MixtapeBuilder recipients={recipients} preselect={recipients.some((r) => r.id === to) ? to! : null} />
      ) : (
        <EmptyState title="Nobody to send to yet" body="Mixtapes go to your matches and connections. Once you have some, you can make them one." href="/matches" cta="Find your people" />
      )}
    </div>
  );
}
