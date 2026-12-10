import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <svg viewBox="0 0 120 120" className="w-32 animate-spin-slow" aria-hidden>
        <circle cx="60" cy="60" r="58" fill="#1b1915" />
        {[48, 40, 32].map((r) => (
          <circle key={r} cx="60" cy="60" r={r} fill="none" stroke="#3a362f" strokeWidth="1" />
        ))}
        <circle cx="60" cy="60" r="20" fill="#e5432d" />
        <path d="M2 64 L118 52" stroke="#f2ece0" strokeWidth="5" />
        <circle cx="60" cy="60" r="3" fill="#f2ece0" />
      </svg>
      <p className="kicker mt-6">Error 404</p>
      <h1 className="headline mt-1 text-5xl">The record skipped</h1>
      <p className="mt-2 font-serif text-lg italic text-ink-soft">This page doesn&apos;t exist, or it isn&apos;t yours to hear.</p>
      <Link href="/matches" className="btn-primary mt-7">
        Drop the needle back
      </Link>
    </main>
  );
}
