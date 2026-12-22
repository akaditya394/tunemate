/** Two lights crossing, and the name. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[1.3em] font-extrabold leading-none tracking-[-0.035em] ${className}`}>
      <svg viewBox="0 0 34 24" className="h-[1.05em] w-auto" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="rgb(var(--accent))" />
        <circle cx="22" cy="12" r="11" fill="rgb(var(--ink))" fillOpacity="0.9" />
        <path d="M17 2.200a11 11 0 0 1 0 19.600 11 11 0 0 1 0-19.600z" fill="rgb(var(--paper))" />
      </svg>
      TuneMate
    </span>
  );
}
