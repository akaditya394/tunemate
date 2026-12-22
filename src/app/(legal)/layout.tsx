import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Credits } from "@/components/Credits";
import { LEGAL_LINKS, LEGAL_UPDATED } from "@/lib/legal";

/** The fine print: readable column, the same masthead as the landing page, and links between the three pages. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto max-w-3xl px-4 pb-16 pt-5 md:px-8">
      <header className="mb-10 flex items-center justify-between">
        <Link href="/" aria-label="TuneMate home">
          <Logo className="text-[1.75em]" />
        </Link>
        <ThemeToggle />
      </header>
      <nav aria-label="Policies" className="mb-6 flex flex-wrap gap-2 text-[15px]">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="btn-ghost btn-sm">
            {l.label}
          </Link>
        ))}
      </nav>
      <article className="legal">
        {children}
        <p className="mt-10 text-[15px] text-ink-muted">Last updated {LEGAL_UPDATED}</p>
      </article>
      <Credits className="mt-12 border-t border-ink pt-5" />
    </main>
  );
}
