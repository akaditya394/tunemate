import type { Metadata } from "next";
import Link from "next/link";
import { Credits } from "@/components/Credits";
import { Frame } from "@/components/Frame";
import { Light } from "@/components/Light";
import { Logo } from "@/components/Logo";
import { Shelf } from "@/components/Shelf";
import { SongColumns } from "@/components/SongColumns";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getFrontSongs } from "@/server/services/frontpage";

export const metadata: Metadata = { alternates: { canonical: "/" } };
// The songs on this page are real, so it's rebuilt at most once an hour.
export const revalidate = 3600;

const STEPS = [
  { title: "Bring your playlists", body: "Paste a YouTube or YouTube Music link, or type the songs you love. Every track shows up, ready to play." },
  { title: "See what they say", body: "Your artists, genres, eras and languages, the kind of listener you are, and the paragraph your friends would write about you." },
  { title: "Meet your people", body: "Everyone here, ranked by how close their taste sits to yours. You hear the songs you share before you say a word." },
];

const PLACES = [
  { name: "Mixtapes", line: "Five to ten songs, in order, for one person." },
  { name: "Song of the Day", line: "You get one. Make it count." },
  { name: "Hot Takes", line: "Unpopular opinions, put to a vote." },
  { name: "Five-Song Challenge", line: "A new prompt every week, answered in exactly five." },
  { name: "Dusty Bins", line: "Songs only one or two people here have." },
  { name: "Exquisite Corpse", line: "Build a playlist blind, one person at a time." },
];

export default async function Landing() {
  const songs = await getFrontSongs();
  const [a, b] = songs;
  const wall = songs.slice(0, 7);
  const list = songs.map((s) => ({ title: s.title, artist: s.artist, art_url: s.art, url: null }));

  return (
    <div className="min-h-dvh overflow-x-clip" data-room="people">
      <header className="topbar sticky top-0 z-30">
        <div className="mx-auto flex h-[var(--bar)] max-w-[1360px] items-center justify-between px-4 md:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="btn text-ink hover:bg-ink/10">
              Log in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-20 px-4 pb-24 md:space-y-28 md:px-8">
        <section className="stock bleed top pb-4 md:pb-8">
          <Light left={a?.art} right={b?.art} />
          <div className="grid items-center gap-x-14 gap-y-12 md:min-h-[560px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0 pt-4">
              <h1 className="display text-[clamp(44px,6vw,84px)]">Find the people who listen like you</h1>
              <p className="mt-6 max-w-[44ch] text-[19px] leading-snug text-ink-soft sm:text-[22px]">Bring your playlists. TuneMate reads them song by song and shows you who&apos;s actually on your wavelength.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/login?mode=signup" className="btn-primary min-h-[52px] px-7 text-[17px]">
                  Join with a playlist
                </Link>
                <Link href="/login" className="btn-ghost min-h-[52px] px-7 text-[17px]">
                  I&apos;ve got an account
                </Link>
              </div>
            </div>
            {/* Two listeners' covers with the shared ones in the middle: the idea of the whole thing. */}
            {wall.length === 7 && (
              <div className="group mx-auto grid w-full max-w-[600px] grid-cols-4 gap-2.5" data-queue>
                {wall.map((s, i) => (
                  <Frame key={s.art} url={s.art} seed={s.title} play={{ title: s.title, artist: s.artist }} className={`w-full animate-drop shadow-art ${["", "mt-[28%]", "mt-[-14%]", "mt-[14%]", "", "col-span-2 -mt-[2%]", "mt-[14%]"][i]}`} style={{ animationDelay: `${i * 70}ms` }} />
                ))}
              </div>
            )}
          </div>
        </section>

        {list.length >= 8 && (
          <Shelf id="shared-here" title="On more than one playlist here" caption="Real songs that members have in common. Press one.">
            <SongColumns songs={list} />
          </Shelf>
        )}

        <section aria-labelledby="how">
          <h2 id="how" className="sr-only">
            How it works
          </h2>
          <ol className="grid gap-x-14 gap-y-10 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.title}>
                <h3 className="display text-[26px] sm:text-[30px]">{s.title}</h3>
                <p className="mt-3 max-w-[40ch] text-[18px] leading-snug text-ink-soft">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <h2 className="display text-[34px] sm:text-[56px]">The rarer the song, the more it says</h2>
          <p className="max-w-[46ch] text-[18px] leading-snug text-ink-soft sm:text-[21px]">Everybody has the number one single, so it barely moves your score. The one demo only two of you saved moves it a lot. That&apos;s who you&apos;ll see first.</p>
        </section>

        <section aria-labelledby="then">
          <h2 id="then" className="display text-[26px] sm:text-[32px]">
            Then there&apos;s plenty to do together
          </h2>
          <ul className="mt-6 grid gap-x-14 md:grid-cols-2">
            {PLACES.map((p) => (
              <li key={p.name} className="flex flex-wrap items-baseline gap-x-6 border-t border-ink py-4">
                <h3 className="headline w-[210px] text-[20px]">{p.name}</h3>
                <p className="flex-1 basis-[240px] text-[17px] leading-snug text-ink-soft">{p.line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="stock flex flex-wrap items-center justify-between gap-x-12 gap-y-6 overflow-hidden px-6 py-10 sm:px-12 sm:py-14">
          <Light left={songs[2]?.art} right={songs[3]?.art} />
          <div className="min-w-0">
            <h2 className="display text-[32px] sm:text-[48px]">Put a playlist in, see who turns up</h2>
            <p className="mt-3 max-w-[48ch] text-[17px] leading-snug text-ink-soft">It&apos;s free. Your email and exact location are never shown to anyone.</p>
          </div>
          <Link href="/login?mode=signup" className="btn-primary min-h-[52px] px-7 text-[17px]">
            Join with a playlist
          </Link>
        </section>
      </main>

      <footer className="border-t border-ink">
        <Credits className="mx-auto max-w-[1360px] px-4 py-7 md:px-8" />
      </footer>
    </div>
  );
}
