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
    { bg: "#2b44c9", rot: "-rotate-[9deg]", pos: "left-0 top-10", label: "late night drives" },
    { bg: "#f5d547", rot: "rotate-[5deg]", pos: "left-16 top-0", label: "songs for the 2am kitchen" },
  ];
  return (
    <div className="relative mx-auto h-[300px] w-[300px] sm:h-[340px] sm:w-[340px]" aria-hidden>
      {sleeves.map((s) => (
        <div key={s.label} className={`absolute ${s.pos} ${s.rot} h-52 w-52 border-[1.5px] border-ink sm:h-60 sm:w-60`} style={{ background: s.bg }}>
          <div className="halftone absolute inset-0 opacity-60" />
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
        <div className="relative h-52 w-52 -rotate-2 border-[1.5px] border-ink bg-riso-red sm:h-60 sm:w-60">
          <div className="halftone absolute inset-0 opacity-50" />
          <span className="headline absolute left-3 top-3 text-[44px] text-cream">
            your
            <br />
            crate
          </span>
          <span className="absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-[0.2em] text-cream">Vol. 01 · 47 tracks</span>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <div className="border-b-[1.5px] border-ink bg-ink py-1.5 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-paper">
        Issue No. 01 <span className="hidden sm:inline">· Printed on the internet</span> · Headphones recommended
      </div>

      <main className="mx-auto max-w-6xl px-5">
        <header className="flex items-center justify-between py-5">
          <Logo className="text-lg" />
          <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link href="/login" className="font-mono text-xs font-semibold uppercase tracking-[0.14em] underline decoration-riso-red decoration-2 underline-offset-4 hover:text-riso-red">
            Log in
          </Link>
          </div>
        </header>

        <section className="grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:pt-14">
          <div className="animate-fade-up">
            <p className="kicker">A matchmaker for music nerds</p>
            <h1 className="headline mt-4 text-[17vw] sm:text-[110px] lg:text-[124px]">
              Find the
              <br />
              people who
              <br />
              listen <span className="text-riso-red">like you.</span>
            </h1>
            <p className="mt-6 max-w-lg font-serif text-xl leading-snug text-ink-soft sm:text-[22px]">
              Share your playlists. TuneMate reads them track by track and shows you who&apos;s{" "}
              <em className="highlight not-italic text-ink">actually</em> on your wavelength, down to the B-sides.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login?mode=signup" className="btn-primary px-6 py-3 text-[13px]">
                Start your crate →
              </Link>
              <Link href="/login" className="btn-ghost px-6 py-3 text-[13px]">
                I&apos;ve got an account
              </Link>
              <span className="ml-2 hidden -rotate-6 font-hand text-2xl font-bold leading-none text-riso-blue sm:inline">
                ← no ads, no feeds,
                <br />
                just taste
              </span>
            </div>
          </div>
          <Crate />
        </section>
      </main>

      {/* Genre ticker */}
      <div className="-rotate-1 border-y-[1.5px] border-ink bg-ink py-3" aria-hidden>
        <div className="flex w-max animate-marquee gap-6 whitespace-nowrap">
          {[...GENRES, ...GENRES].map((g, i) => (
            <span key={i} className="headline text-3xl text-riso-yellow">
              {g} <span className="mx-3 text-riso-red">✺</span>
            </span>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-5">
        <section className="grid gap-12 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <p className="kicker">How it plays</p>
            <h2 className="headline mt-3 text-6xl">Side A</h2>
            <p className="mt-4 max-w-sm font-serif text-lg italic text-ink-soft">
              Four tracks, no skips. The whole thing takes about as long as a pop song.
            </p>
          </div>
          <ol className="border-t-[1.5px] border-ink">
            {TRACKLIST.map((t) => (
              <li key={t.n} className="group grid grid-cols-[3rem_1fr_auto] gap-x-4 border-b-[1.5px] border-ink py-5">
                <span className="font-mono text-sm font-semibold text-riso-red">{t.n}</span>
                <div>
                  <h3 className="headline text-[28px] transition group-hover:text-riso-red">{t.title}</h3>
                  <p className="mt-1 max-w-md text-[15px] text-ink-soft">{t.body}</p>
                </div>
                <span className="font-mono text-sm tabular-nums text-ink-muted">{t.time}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative mb-20 grid gap-8 border-[1.5px] border-ink bg-riso-yellow p-8 sm:p-12 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="headline text-[84px] leading-[0.85] text-ink sm:text-[120px]">
            B-sides
            <br />
            <span className="text-riso-red">&gt;</span> hits
          </div>
          <div>
            <p className="kicker text-ink">The fine print, but fun</p>
            <p className="mt-3 font-serif text-2xl leading-snug sm:text-[28px]">
              A shared deep cut counts for far more than a shared chart-topper. Everyone has heard the hits. The band with 400
              monthly listeners is what actually makes you two click.
            </p>
          </div>
          <span className="absolute -top-4 right-6 rotate-3 border-[1.5px] border-ink bg-paper-light px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em]">
            Our matching, explained
          </span>
        </section>
      </main>

      <footer className="border-t-[1.5px] border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-4 px-5 py-6 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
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
