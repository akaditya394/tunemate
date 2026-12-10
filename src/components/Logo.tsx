/** Wordmark: a little record with a red label, then the name set like a gig poster. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`group inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-[1.6em] w-[1.6em] transition-transform duration-1000 ease-out group-hover:rotate-[200deg]" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#1b1915" className="stroke-ink" strokeWidth="1" />
        <circle cx="16" cy="16" r="11.5" fill="none" stroke="#3a362f" strokeWidth=".8" />
        <circle cx="16" cy="16" r="8.5" fill="none" stroke="#3a362f" strokeWidth=".8" />
        <circle cx="16" cy="16" r="5.6" fill="#e5432d" />
        <path d="M13 14.2a3.4 3.4 0 0 1 4.6-1" stroke="#faf6ee" strokeWidth=".9" fill="none" strokeLinecap="round" />
        <circle cx="16" cy="16" r="1.1" fill="#f2ece0" />
      </svg>
      <span className="font-display text-[1.25em] uppercase leading-none tracking-[0.04em]">Tunemate</span>
    </span>
  );
}
