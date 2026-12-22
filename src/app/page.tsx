import type { Metadata } from "next";
import Link from "next/link";
import { Credits } from "@/components/Credits";
import { Splice } from "@/components/Light";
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
  const list = songs.map((s) => ({ title: s.title, artist: s.artist, art_url: s.art, url: null }));

  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="topbar sticky top-0 z-30">
        <div className="mx-auto flex h-[var(--bar)] max-w-[1360px] items-center justify-between px-4 md:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="btn text-ink hover:text-accent">
              Log in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-20 px-4 pb-24 md:space-y-28 md:px-8">
        <section className="stock bleed top flex flex-col justify-end pb-8 md:min-h-[min(820px,calc(100dvh-var(--bar)))] md:pb-12">
          <Splice art={[...new Set(songs.map((s) => s.art))].slice(1, 9)} />
          <h1 className="display text-[10.2vw] !leading-[1.13] md:text-[clamp(52px,7.4vw,118px)]">
            <span className="cut">Find the people who</span> <br className="md:hidden" />
            <span className="cut cut-ink md:whitespace-nowrap">listen <br className="md:hidden" />like you</span>
          </h1>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <p className="max-w-[42ch] bg-paper p-4 text-[18px] leading-snug sm:text-[20px]">Bring your playlists. TuneMate reads them song by song and shows you who&apos;s actually on your wavelength.</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/login?mode=signup" className="btn-primary min-h-[56px] px-7 text-[17px]">
                Join with a playlist
              </Link>
              <Link href="/login" className="btn-ghost min-h-[56px] px-7 text-[17px]">
                I&apos;ve got an account
              </Link>
            </div>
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
          <ol className="grid gap-[2px] border-2 border-accent bg-accent md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.title} className="bg-paper p-6 sm:p-8">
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

        <section className="flex flex-wrap items-center justify-between gap-x-12 gap-y-6 bg-accent px-6 py-10 text-accent-on sm:px-12 sm:py-14">
          <div className="min-w-0">
            <h2 className="display !text-accent-on text-[32px] sm:text-[52px]">Put a playlist in, see who turns up</h2>
            <p className="mt-3 max-w-[48ch] text-[17px] font-medium leading-snug">It&apos;s free. Your email and exact location are never shown to anyone.</p>
          </div>
          <Link href="/login?mode=signup" className="btn min-h-[56px] bg-paper text-ink hover:bg-ink hover:text-paper px-7 text-[17px]">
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
