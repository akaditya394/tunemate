import { requireUser } from "@/lib/supabase/server";
import { hasSpotifyLink } from "@/lib/spotify/tokens";
import { PageHeader } from "@/components/PageHeader";
import { RecordSleeve } from "@/components/RecordSleeve";
import { AddPlaylistForm } from "./AddPlaylistForm";
import { MusicAccounts } from "./MusicAccounts";
import { accountStatuses } from "@/lib/music/accounts";

const SPOTIFY_MESSAGES: Record<string, { tone: "ok" | "err"; text: string }> = {
  connected: { tone: "ok", text: "Spotify connected. Paste your playlist links again." },
  error: { tone: "err", text: "Couldn't connect Spotify. Please try again." },
  "not-configured": { tone: "err", text: "Spotify isn't configured on this server yet." },
};

const MUSIC_MESSAGES: Record<string, { tone: "ok" | "err"; text: string }> = {
  "youtube-connected": { tone: "ok", text: "YouTube connected. Now pick the playlists that belong in your crate." },
  "youtube-cancelled": { tone: "err", text: "YouTube sign-in was cancelled. Nothing was changed." },
  "youtube-no-scope": { tone: "err", text: "Tunemate needs permission to see your YouTube playlists. Try again and leave that box ticked." },
  "youtube-error": { tone: "err", text: "Couldn't connect YouTube. Please try again." },
  "youtube-unavailable": { tone: "err", text: "YouTube sign-in isn't switched on yet. Pasting playlist links still works." },
};

export default async function PlaylistsPage({ searchParams }: { searchParams: Promise<{ spotify?: string; music?: string }> }) {
  const { supabase, user } = await requireUser();
  const { spotify, music } = await searchParams;
  const [{ data: playlists }, spotifyLinked, accounts] = await Promise.all([
    supabase
      .from("playlists")
      .select("id, platform, title, cover_url, track_count, hidden, include_in_analysis, owner_name")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    hasSpotifyLink(user.id).catch(() => false),
    accountStatuses(user.id),
  ]);
  const banner = spotify ? SPOTIFY_MESSAGES[spotify] : music ? MUSIC_MESSAGES[music] : undefined;
  const counts: Record<string, number> = {};
  for (const p of playlists ?? []) counts[p.platform] = (counts[p.platform] ?? 0) + 1;
  const total = (playlists ?? []).reduce((s, p) => s + (p.track_count ?? 0), 0);

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Your playlists"
        title={
          <>
            The <span className="text-riso-red">crate</span>
          </>
        }
        standfirst="Everything in here shapes your liner notes and who you match with."
      >
        {!!playlists?.length && (
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
            {playlists.length} {playlists.length === 1 ? "record" : "records"} · {total} tracks
          </p>
        )}
      </PageHeader>

      {banner && <p className={banner.tone === "ok" ? "note-ok" : "note-err"}>{banner.text}</p>}

      <MusicAccounts accounts={accounts} counts={counts} />

      <AddPlaylistForm
        spotifyLinked={spotifyLinked}
        spotifyConfigured={Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)}
      />

      {playlists?.length ? (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {playlists.map((p) => (
            <li key={p.id}>
              <RecordSleeve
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
      ) : (
        <p className="text-center font-hand text-2xl text-ink-muted">nothing in the crate yet. drop a link up there ↑</p>
      )}
    </div>
  );
}
