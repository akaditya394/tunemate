import Link from "next/link";
import { LEGAL_LINKS } from "@/lib/legal";

const LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/adityapocketedit" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aditya-kumar-15a9491a4/" },
];

const link = "inline-block py-1 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent";

/** Who made it, where to find them, and the policies. */
export function Credits({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-baseline gap-x-6 gap-y-1 text-[15px] text-ink-muted ${className}`}>
      <p className="mr-auto">
        Made by <span className="font-bold text-ink">Aditya Kumar</span>
      </p>
      {LINKS.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={link}>
          {l.label}
        </a>
      ))}
      {LEGAL_LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={link}>
          {l.label}
        </Link>
      ))}
    </div>
  );
}
