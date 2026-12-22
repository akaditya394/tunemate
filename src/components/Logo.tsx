/** Two pictures cut into strips and spliced together, and the name. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`mast inline-flex items-center gap-2.5 text-[1.12em] leading-none text-accent ${className}`}>
      <svg viewBox="0 0 28 28" className="h-[1.35em] w-auto" fill="currentColor" aria-hidden>
        <path d="M0 0h6v20H0zM7.300 8h6v20h-6zM14.700 0h6v20h-6zM22 8h6v20h-6z" />
      </svg>
      TuneMate
    </span>
  );
}
