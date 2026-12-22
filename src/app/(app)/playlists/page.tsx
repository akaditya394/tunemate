import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { PlaylistCard } from "@/components/PlaylistCard";
import { SectionHead } from "@/components/SectionHead";
import { AddPlaylistForm } from "./AddPlaylistForm";
import { AddSongsForm } from "./AddSongsForm";
import { MusicAccounts } from "./MusicAccounts";
import { getCrate } from "@/server/services/playlists";

const SPOTIFY_MESSAGES: Record<string, { tone: "ok" | "err"; text: string }> = {
  connected: { tone: "ok", text: "Spotify connected. Paste your playlist links again." },
  error: { tone: "err", text: "Couldn't connect Spotify. Please try again." },
  "not-configured": { tone: "err", text: "Spotify isn't configured on this server yet." },
};

const MUSIC_MESSAGES: Record<string, { tone: "ok" | "err"; text: string }> = {
  "youtube-connected": { tone: "ok", text: "YouTube connected. Now pick the playlists that belong here." },
  "youtube-cancelled": { tone: "err", text: "YouTube sign-in was cancelled. Nothing was changed." },
  "youtube-no-scope": { tone: "err", text: "TuneMate needs permission to see your YouTube playlists. Try again and leave that box ticked." },
  "youtube-error": { tone: "err", text: "Couldn't connect YouTube. Please try again." },
  "youtube-unavailable": { tone: "err", text: "YouTube sign-in isn't switched on yet. Pasting playlist links still works." },
};

// Importing from a connected account runs here as a server action: a few playlists per call, each fetched then matched.
export const maxDuration = 60;

export default async function PlaylistsPage({ searchParams }: { searchParams: Promise<{ spotify?: string; music?: string }> }) {
  const { spotify, music } = await searchParams;
  const { playlists, spotifyLinked, accounts } = await getCrate(await requireUser());
  const banner = spotify ? SPOTIFY_MESSAGES[spotify] : music ? MUSIC_MESSAGES[music] : undefined;
  const counts: Record<string, number> = {};
  for (const p of playlists ?? []) counts[p.platform] = (counts[p.platform] ?? 0) + 1;
  const total = (playlists ?? []).reduce((s, p) => s + (p.track_count ?? 0), 0);

  return (
    <div className="space-y-12">
      <PageHeader
        lines={["Your playlists"]}
        art={(playlists ?? []).filter((p) => p.cover_url).map((p) => ({ url: p.cover_url, seed: p.id }))}
        standfirst={
          playlists?.length
            ? `${playlists.length} ${playlists.length === 1 ? "playlist" : "playlists"}, ${total} songs. This is what you're matched on.`
            : "Whatever you put here is what you're matched on."
        }
      />

      {banner && <p className={banner.tone === "ok" ? "note-ok" : "note-err"}>{banner.text}</p>}

      {!!playlists?.length && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
          {playlists.map((p) => (
            <li key={p.id}>
              <PlaylistCard
                href={`/playlists/${p.id}`}
                id={p.id}
                title={p.title}
                coverUrl={p.cover_url}
                platform={p.platform}
                trackCount={p.track_count}
                hidden={p.hidden}
                excluded={p.include_in_analysis === false}
              />
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="add-heading">
        <SectionHead size="lg" id="add-heading" title={playlists?.length ? "Add more" : "Start here"} caption="Paste a link, type a few songs, or do both." />
        <div className="mt-6 grid items-start gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <AddPlaylistForm
            spotifyLinked={spotifyLinked}
            spotifyConfigured={Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)}
          />
          <AddSongsForm />
        </div>
      </section>

      {/* Only when it can do something: account sign-in switched on, or an account already linked. */}
      {accounts.some((a) => a.available || a.connected) && <MusicAccounts accounts={accounts} counts={counts} />}
    </div>
  );
}
