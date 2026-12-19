import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Credits } from "@/components/Credits";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const TRACKLIST = [
  { n: "A1", title: "Drop your playlists", time: "0:30", body: "Paste a YouTube Music or YouTube playlist link. Every track shows up, player included." },
  { n: "A2", title: "Read your liner notes", time: "0:05", body: "Top artists, genres, eras and the vibe your library gives off. Wrapped, minus the waiting." },
  { n: "A3", title: "Meet your people", time: "∞", body: "Everyone ranked by how close their taste sits to yours. Deep cuts count for more than chart hits." },
  { n: "A4", title: "Swap songs", time: "3:33", body: "Both say yes, then chat one-on-one. Paste a link and it turns into a playable card." },
];

const GENRES = ["Shoegaze", "City pop", "Bollywood", "Afrobeats", "Dream pop", "Lo-fi", "Garage", "Qawwali", "Bossa nova", "Emo", "Jungle", "Indie folk", "K-pop", "Ambient", "Hip-hop", "Desi indie"];

/** Three sleeves fanned out with a record sliding from the front one. Pure decoration. */
function Crate() {
  const sleeves = [
    { bg: "#2b44c9", rot: " ", pos: "left-0 top-10", label: "late night drives" },
    { bg: "#f5d547", rot: " ", pos: "left-16 top-0", label: "songs for the 2am kitchen" },
  ];
  return (
    <div className="relative mx-auto h-[300px] w-[300px] sm:h-[340px] sm:w-[340px]" aria-hidden>
      {sleeves.map((s) => (
        <div key={s.label} className={`absolute ${s.pos} ${s.rot} h-52 w-52 rounded-art sm:h-60 sm:w-60`} style={{ background: s.bg }}>
          <div className="absolute inset-0 opacity-60" />
          <span className={`headline absolute left-3 right-3 top-3 text-xl ${s.bg === "#f5d547" ? "text-vinyl" : "text-cream"}`}>{s.label}</span>
        </div>
      ))}
      <div className="group absolute left-10 top-24 sm:left-12 sm:top-28">
        <div className="absolute left-16 top-2 h-48 w-48 animate-spin-slow rounded-full bg-vinyl sm:left-24 sm:h-56 sm:w-56" style={{ animationDuration: "6s" }}>
          <div className="absolute inset-4 rounded-full border border-ink-soft" />
          <div className="absolute inset-9 rounded-full border border-ink-soft" />
          <div className="absolute inset-[37%] rounded-full bg-riso-red" />
          <div className="absolute inset-[48%] rounded-full bg-paper" />
        </div>
        <div className="relative h-52 w-52 rounded-art bg-riso-red sm:h-60 sm:w-60">
          <div className="absolute inset-0 opacity-50" />
          <span className="headline absolute left-4 top-4 text-[40px] text-vinyl">
            your
            <br />
            crate
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <main className="mx-auto max-w-6xl px-5">
        <header className="flex items-center justify-between py-5">
          <Logo className="text-lg" />
          <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link href="/login" className="text-[13px] font-semibold underline decoration-riso-red decoration-2 underline-offset-4 hover:text-riso-red">
            Log in
          </Link>
          </div>
        </header>

        <section className="grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:pt-14">
          <div className="animate-fade-up">
            <p className="kicker">A matchmaker for music nerds</p>
            <h1 className="headline mt-4 text-[15.5vw] leading-[0.92] sm:text-[80px] lg:text-[92px]">
              Find the
              <br />
              people who
              <br />
              listen <span className="text-riso-red">like you.</span>
            </h1>
            <p className="mt-6 max-w-lg text-xl leading-snug text-ink-soft sm:text-[22px]">
              Share your playlists. TuneMate reads them track by track and shows you who&apos;s{" "}
              <strong className="font-semibold text-ink">actually</strong> on your wavelength, down to the B-sides.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login?mode=signup" className="btn-primary px-7">
                Start your crate
              </Link>
              <Link href="/login" className="btn-ghost px-7">
                I&apos;ve got an account
              </Link>
            </div>
          </div>
          <Crate />
        </section>
      </main>

      {/* Genres sliding past a fixed needle, like the dial on People */}
      <div className="relative overflow-hidden bg-paper-light pb-0 pt-8" aria-hidden>
        <div className="flex w-max animate-marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex">
              {GENRES.map((g) => (
                <span key={g} className="dial-ticks w-[200px] pb-11 text-center text-[19px] font-semibold text-ink-soft">
                  {g}
                </span>
              ))}
            </div>
          ))}
        </div>
        <span className="absolute inset-y-4 left-1/2 -ml-[2px] w-1 rounded-full bg-riso-red" />
      </div>

      <main className="mx-auto max-w-6xl px-5">
        <section className="grid gap-12 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <p className="kicker">How it plays</p>
            <h2 className="headline mt-3 text-[40px] sm:text-[52px]">Side A</h2>
            <p className="mt-4 max-w-sm text-lg text-ink-soft">
              Four tracks, no skips. The whole thing takes about as long as a pop song.
            </p>
          </div>
          <ol>
            {TRACKLIST.map((t) => (
              <li key={t.n} className="group grid grid-cols-[3rem_1fr_auto] gap-x-4 py-5">
                <span className="text-sm font-semibold text-riso-red">{t.n}</span>
                <div>
                  <h3 className="headline text-[20px] transition group-hover:text-riso-red">{t.title}</h3>
                  <p className="mt-1 max-w-md text-[15px] text-ink-soft">{t.body}</p>
                </div>
                <span className="text-sm tabular-nums text-ink-muted">{t.time}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative mb-20 grid gap-8 rounded-card bg-riso-yellow lg:gap-16 p-8 text-vinyl sm:p-12 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="headline text-[59px] leading-none sm:text-[84px]">
            B-sides
            <br />
            beat hits
          </div>
          <div>
            <p className="text-[14px] font-semibold text-vinyl/70">Our matching, explained</p>
            <p className="mt-3 text-2xl leading-snug sm:text-[28px]">
              A shared deep cut counts for far more than a shared chart-topper. Everyone has heard the hits. The band with 400
              monthly listeners is what actually makes you two click.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-4 px-5 py-6 text-[13px] text-ink-muted">
          <div>
            <p>Your email and exact location are never shown to anyone.</p>
            <p className="mt-1.5">Made with headphones on ♪</p>
          </div>
          <Credits className="sm:text-right [&>p:last-child]:sm:justify-end" />
        </div>
      </footer>
    </div>
  );
}
