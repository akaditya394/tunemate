import type { Metadata } from "next";
import Link from "next/link";
import { Credits } from "@/components/Credits";
import { Logo } from "@/components/Logo";
import { Shelf } from "@/components/Shelf";
import { SongColumns } from "@/components/SongColumns";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Wall } from "@/components/Wall";
import { Weave } from "@/components/Weave";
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
  const covers = [...new Set(songs.map((s) => s.art))];
  const list = songs.map((s) => ({ title: s.title, artist: s.artist, art_url: s.art, url: null }));

  return (
    <div className="min-h-dvh overflow-x-clip">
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
        <section className="stock bleed top flex flex-col justify-end pb-8 md:min-h-[min(860px,calc(100dvh-var(--bar)-62px))] md:pb-14">
          <Wall art={covers.slice(1, 3)} seed="tunemate" />
          <h1 className="display text-[19.4vw] !leading-[0.86] md:text-[clamp(84px,11.2vw,176px)]">Find the people who listen like you</h1>
          <p className="mt-6 max-w-[42ch] text-[19px] font-medium leading-snug sm:text-[21px]">Bring your playlists. TuneMate reads them song by song and shows you who&apos;s actually on your wavelength.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/login?mode=signup" className="btn-primary min-h-[56px] px-7 text-[17px]">
              Join with a playlist
            </Link>
            <Link href="/login" className="btn-ghost min-h-[56px] px-7 text-[17px]">
              I&apos;ve got an account
            </Link>
          </div>
        </section>

        {list.length >= 8 && (
          <div className="stock bleed pair-1 !mt-0 overflow-hidden" aria-hidden>
            <p className="mast flex w-max animate-marquee whitespace-nowrap py-3 text-[30px] leading-none [animation-duration:70s] hover:[animation-play-state:paused]">
              {[...list, ...list].map((s, i) => (
                <span key={i} className="pr-10">
                  {s.title} <span className="opacity-60">{s.artist}</span>
                </span>
              ))}
            </p>
          </div>
        )}

        {list.length >= 8 && (
          <Shelf id="shared-here" title="On more than one playlist here" caption="Real songs that members have in common. Press one.">
            <SongColumns songs={list} />
          </Shelf>
        )}

        <section aria-labelledby="how">
          <h2 id="how" className="sr-only">
            How it works
          </h2>
          <ol className="grid gap-2 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className={`stock group flex flex-col overflow-hidden pair-${[2, 3, 5][i]}`}>
                <span className="block h-[110px] md:h-[170px]">
                  <Weave seed={s.title} cols={20} rows={6} />
                </span>
                <span className="block p-6 sm:p-7">
                  <h3 className="display text-[40px] sm:text-[48px]">{s.title}</h3>
                  <p className="mt-3 max-w-[40ch] text-[18px] leading-snug text-ink-soft">{s.body}</p>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <h2 className="display text-[50px] sm:text-[82px]">The rarer the song, the more it says</h2>
          <p className="max-w-[46ch] text-[18px] leading-snug text-ink-soft sm:text-[21px]">Everybody has the number one single, so it barely moves your score. The one demo only two of you saved moves it a lot. That&apos;s who you&apos;ll see first.</p>
        </section>

        <section aria-labelledby="then">
          <h2 id="then" className="display text-[38px] sm:text-[47px]">
            Then there&apos;s plenty to do together
          </h2>
          <ul className="mt-6 grid gap-x-14 md:grid-cols-2">
            {PLACES.map((p, i) => (
              <li key={p.name} className="group flex items-center gap-5 border-t border-ink py-4">
                <span className={`block h-16 w-16 shrink-0 pair-${i}`}>
                  <Weave seed={p.name} cols={7} rows={3} />
                </span>
                <span className="min-w-0">
                  <h3 className="headline text-[21px]">{p.name}</h3>
                  <p className="mt-0.5 text-[17px] leading-snug text-ink-soft">{p.line}</p>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="stock pair-4 flex flex-wrap items-center justify-between gap-x-12 gap-y-6 px-6 py-10 sm:px-12 sm:py-14">
          <div className="min-w-0">
            <h2 className="display text-[47px] sm:text-[76px]">Put a playlist in, see who turns up</h2>
            <p className="mt-3 max-w-[48ch] text-[17px] font-medium leading-snug">It&apos;s free. Your email and exact location are never shown to anyone.</p>
          </div>
          <Link href="/login?mode=signup" className="btn-primary min-h-[56px] px-7 text-[17px]">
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
