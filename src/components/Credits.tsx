import Link from "next/link";
import { LEGAL_LINKS } from "@/lib/legal";

const LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/adityapocketedit" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aditya-kumar-15a9491a4/" },
];

const link = "inline-block py-1 underline decoration-riso-red decoration-[1.5px] underline-offset-[3px] hover:text-riso-red";

/** Liner-note style credit line: who made it, where to find them, and the fine print. */
export function Credits({ className = "" }: { className?: string }) {
  return (
    <div className={`font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted ${className}`}>
      <p>
        Made by <span className="font-semibold text-ink">Aditya Kumar</span>
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4">
        {LINKS.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={link}>
            {l.label} ↗
          </a>
        ))}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-4">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={link}>
            {l.label}
          </Link>
        ))}
      </p>
    </div>
  );
}
