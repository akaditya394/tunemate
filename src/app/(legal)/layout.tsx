import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Credits } from "@/components/Credits";
import { LEGAL_LINKS, LEGAL_UPDATED } from "@/lib/legal";

/** The fine print: readable column, the same masthead as the landing page, and links between the three pages. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto max-w-2xl px-5 pb-16 pt-8">
      <header className="mb-10 flex items-center justify-between">
        <Link href="/" aria-label="TuneMate home">
          <Logo className="text-xl" />
        </Link>
        <ThemeToggle />
      </header>
      <nav aria-label="Policies" className="mb-6 flex flex-wrap gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="btn-ghost btn-sm">
            {l.label}
          </Link>
        ))}
      </nav>
      <article className="legal sheet p-6 sm:p-8">
        {children}
        <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">Last updated {LEGAL_UPDATED}</p>
      </article>
      <Credits className="mt-10 text-center [&>p]:justify-center" />
    </main>
  );
}
