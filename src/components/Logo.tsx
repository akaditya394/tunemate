/** Four strips, like levels, one in each of four colours, and the name. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`mast inline-flex items-center gap-2 text-[1.7em] leading-none text-ink ${className}`}>
      <svg viewBox="0 0 28 28" className="h-[0.92em] w-auto" aria-hidden>
        <path fill="#ff4a26" d="M0 0h6v20H0z" />
        <path fill="#ff8be4" d="M7.300 8h6v20h-6z" />
        <path fill="#5452ff" d="M14.700 0h6v20h-6z" />
        <path fill="#12b368" d="M22 8h6v20h-6z" />
      </svg>
      TuneMate
    </span>
  );
}
