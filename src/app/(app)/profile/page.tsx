import { requireUser } from "@/lib/supabase/server";
import { hasSpotifyLink } from "@/lib/spotify/tokens";
import { spotifyImportsEnabled } from "@/lib/spotify/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { Avatar } from "@/components/Art";
import { PageHeader } from "@/components/PageHeader";
import { Credits } from "@/components/Credits";
import { ProfileForm } from "./ProfileForm";
import { DeleteAccount } from "./DeleteAccount";
import { UnblockButton } from "./UnblockButton";
import { SignInMethods } from "./SignInMethods";
import { GOOGLE_AUTH_ENABLED } from "@/lib/google-auth";
import { Suspense } from "react";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, spotifyLinked, { data: blocks }] = await Promise.all([
    supabase.from("profiles").select("display_name, avatar_url, bio, city, age, discoverable").eq("id", user.id).single(),
    hasSpotifyLink(user.id).catch(() => false),
    supabase.from("blocks").select("blocked_id, created_at").eq("blocker_id", user.id),
  ]);

  // Blocked people can't be read through RLS any more, so fetch just their names server-side.
  const blockedIds = (blocks ?? []).map((b) => b.blocked_id);
  const { data: blockedProfiles } = blockedIds.length
    ? await createAdminClient().from("profiles").select("id, display_name, avatar_url").in("id", blockedIds)
    : { data: [] as { id: string; display_name: string; avatar_url: string | null }[] };

  return (
    <div className="mx-auto max-w-2xl space-y-8 animate-fade-up">
      <PageHeader
        kicker="Profile & privacy"
        title={
          <>
            The <span className="text-riso-red">about me</span>
          </>
        }
        standfirst="Your email and exact location are never shown to anyone. Promise."
      />

      <ProfileForm
        userId={user.id}
        initial={{
          display_name: profile?.display_name ?? "",
          avatar_url: profile?.avatar_url ?? "",
          bio: profile?.bio ?? "",
          city: profile?.city ?? "",
          age: profile?.age ? String(profile.age) : "",
          discoverable: profile?.discoverable ?? true,
        }}
      />

      {GOOGLE_AUTH_ENABLED && (
        <Suspense fallback={<section className="sheet h-48 animate-pulse p-5" />}>
          <SignInMethods />
        </Suspense>
      )}

      {(spotifyImportsEnabled() || spotifyLinked) && (
      <section className="sheet p-5">
        <h2 className="headline text-2xl">Connected accounts</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Spotify</div>
            <div className="text-[13px] text-ink-muted">
              {spotifyLinked ? "Connected. Read-only access to your playlists." : "Needed to import Spotify playlists you own."}
            </div>
          </div>
          {spotifyLinked ? (
            <form action="/api/spotify/disconnect" method="post">
              <button className="btn-ghost btn-sm">Disconnect</button>
            </form>
          ) : (
            <a href="/api/spotify/connect" className="btn-ghost btn-sm">
              Connect
            </a>
          )}
        </div>
      </section>
      )}

      <section className="sheet p-5">
        <h2 className="headline text-2xl">Blocked people</h2>
        {blockedProfiles?.length ? (
          <ul className="mt-3 space-y-2">
            {blockedProfiles.map((b) => (
              <li key={b.id} className="flex items-center gap-3">
                <Avatar url={b.avatar_url} name={b.display_name} seed={b.id} className="h-8 w-8 text-xs" />
                <span className="flex-1 text-sm">{b.display_name}</span>
                <UnblockButton otherId={b.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 font-serif text-[16px] italic text-ink-soft">Nobody. Use the ⋯ menu on any profile or chat to block or report someone.</p>
        )}
      </section>

      <form action="/auth/signout" method="post" className="text-center">
        <button className="btn-ghost w-full">Log out</button>
        <p className="mt-3 font-hand text-xl text-ink-muted">come back soon ♪</p>
      </form>
      <DeleteAccount />
      <Credits className="text-center md:hidden [&>p:last-child]:justify-center" />
    </div>
  );
}
