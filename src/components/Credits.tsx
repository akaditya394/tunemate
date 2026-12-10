const LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/adityapocketedit" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aditya-kumar-15a9491a4/" },
];

/** Liner-note style credit line: who made it, plus where to find them. */
export function Credits({ className = "" }: { className?: string }) {
  return (
    <div className={`font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted ${className}`}>
      <p>
        Made by <span className="font-semibold text-ink">Aditya Kumar</span>
      </p>
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
        {LINKS.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-riso-red decoration-[1.5px] underline-offset-[3px] hover:text-riso-red"
          >
            {l.label} ↗
          </a>
        ))}
      </p>
    </div>
  );
}
