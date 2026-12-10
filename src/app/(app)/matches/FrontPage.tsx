import Link from "next/link";
import { ArtMosaic, type ArtItem } from "@/components/ArtMosaic";
import { ArtGlow } from "@/components/ArtGlow";

export type DeskItem = { href: string; count: number | string; label: string; note: string; tone: "red" | "yellow" | "blue" | "green" | "glass" };

/**
 * The home page masthead: an editorial cover with the member's own sleeves as a collage, then a rail of
 * things actually waiting for them (only items with something in them are passed in).
 */
export function FrontPage({ name, art, personality, desk }: { name: string; art: ArtItem[]; personality: string | null; desk: DeskItem[] }) {
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return (
    <section className="space-y-6">
      <header className="relative grid items-end gap-6 overflow-hidden border-b-[1.5px] border-ink pb-6 md:grid-cols-[1fr_auto]">
        <ArtGlow url={art[0]?.url} x="100%" y="40%" />
        <div className="relative min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="kicker">Your edition</p>
            <span className="eyebrow">{today}</span>
          </div>
          <h1 className="headline mt-3 text-[56px] leading-[0.86] sm:text-[84px] lg:text-[96px]">
            Your <span className="text-riso-red">people</span>
          </h1>
          <p className="mt-3 max-w-lg font-serif text-lg italic leading-snug text-ink-soft sm:text-xl">
            {name ? `${name}, here's` : "Here's"} who&apos;s in tune with you. Shared deep cuts count for more than shared chart-toppers.
          </p>
          {personality && (
            <Link href="/taste" className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-paper-light dark:hover:bg-white/10 dark:hover:text-ink">
              Filed under: {personality} <span aria-hidden>→</span>
            </Link>
          )}
        </div>
        {art.length >= 4 && (
          <Link href="/playlists" aria-label="Your crate" className="group relative mr-14 mt-2 hidden w-52 shrink-0 md:block lg:mr-16 lg:w-60">
            <div
              aria-hidden
              className="absolute inset-y-[6%] -right-[22%] aspect-square rounded-full bg-vinyl shadow-art transition-transform duration-700 ease-out group-hover:translate-x-[8%] group-hover:rotate-[120deg]"
              style={{ backgroundImage: "repeating-radial-gradient(circle, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 4px)" }}
            />
            <ArtMosaic items={art} className="relative rotate-[2deg] rounded-art shadow-art transition-transform duration-500 ease-out group-hover:rotate-0" />
            <span className="absolute -bottom-3 left-3 rotate-[-4deg] rounded-[2px] border-[1.5px] border-ink bg-riso-yellow px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-vinyl">
              On your shelf
            </span>
          </Link>
        )}
      </header>

      {desk.length > 0 && (
        <nav aria-label="On your desk">
          <p className="eyebrow mb-2">On your desk</p>
          <ul className="scroll-thin -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
            {desk.map((d, i) => (
              <li key={d.href} className="w-[44%] shrink-0 snap-start animate-fade-up sm:w-[30%] md:w-auto" style={{ animationDelay: `${120 + i * 60}ms` }}>
                <Link href={d.href} className={`group flex h-full flex-col rounded-card border-[1.5px] p-3.5 transition-[transform,background-color,border-color] duration-300 ease-out hover:-translate-y-0.5 ${TONE[d.tone]}`}>
                  <span className="headline text-[40px] leading-none tabular-nums">{d.count}</span>
                  <span className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]">{d.label}</span>
                  <span className="mt-0.5 line-clamp-2 font-serif text-[14px] italic leading-snug opacity-80">{d.note}</span>
                  <span className="mt-auto pt-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-transform duration-300 group-hover:translate-x-1" aria-hidden>
                    Open →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
}

const TONE: Record<DeskItem["tone"], string> = {
  red: "border-ink bg-riso-red text-cream",
  yellow: "border-ink bg-riso-yellow text-vinyl",
  blue: "border-ink bg-riso-blue text-cream",
  green: "border-ink bg-riso-green text-cream",
  glass: "glass-raised sheet",
};
