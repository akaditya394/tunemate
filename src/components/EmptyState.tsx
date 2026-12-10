import Link from "next/link";

/** Empty state drawn as a blank cassette with a handwritten label. */
export function EmptyState({
  title,
  body,
  href,
  cta,
  scribble,
}: {
  title: string;
  body: string;
  href?: string;
  cta?: string;
  scribble?: string;
}) {
  return (
    <div className="sheet flex flex-col items-center px-6 py-12 text-center">
      <div className="relative mb-6">
        <svg viewBox="0 0 120 76" className="w-36 -rotate-3" aria-hidden>
          <rect x="2" y="2" width="116" height="72" rx="6" fill="#faf6ee" stroke="#1b1915" strokeWidth="2.5" />
          <rect x="12" y="10" width="96" height="34" rx="3" fill="#f5d547" stroke="#1b1915" strokeWidth="2" />
          <rect x="30" y="24" width="60" height="14" rx="7" fill="#faf6ee" stroke="#1b1915" strokeWidth="2" />
          <circle cx="40" cy="31" r="4.5" fill="none" stroke="#1b1915" strokeWidth="2" />
          <circle cx="80" cy="31" r="4.5" fill="none" stroke="#1b1915" strokeWidth="2" />
          <path d="M28 74l6-16h52l6 16" fill="none" stroke="#1b1915" strokeWidth="2" />
          <circle cx="44" cy="66" r="2" fill="#1b1915" />
          <circle cx="76" cy="66" r="2" fill="#1b1915" />
        </svg>
        <span className="absolute left-1/2 top-[13%] -translate-x-1/2 -rotate-3 whitespace-nowrap font-hand text-[15px] font-bold text-ink">
          {scribble ?? "side A: empty"}
        </span>
      </div>
      <h2 className="headline text-3xl">{title}</h2>
      <p className="mt-2 max-w-sm font-serif text-[17px] italic leading-snug text-ink-soft">{body}</p>
      {href && cta && (
        <Link href={href} className="btn-primary mt-6">
          {cta}
        </Link>
      )}
    </div>
  );
}
