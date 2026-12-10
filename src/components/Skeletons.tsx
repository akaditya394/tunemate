/** Loading placeholders shaped like the page that's coming, so content lands where the eye already is. */

export function SkeletonMasthead({ art = false }: { art?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-8 border-b-[1.5px] border-ink pb-6">
      <div className="flex-1 space-y-3">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton h-16 w-3/4 max-w-lg" />
        <div className="skeleton h-4 w-2/3 max-w-md" />
      </div>
      {art && <div className="skeleton hidden aspect-square w-56 shrink-0 md:block" />}
    </div>
  );
}

export function SkeletonCards({ count = 4, art = false, cols = "xl:grid-cols-2" }: { count?: number; art?: boolean; cols?: string }) {
  return (
    <div className={`grid gap-5 ${cols}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="sheet flex animate-fade-in gap-4 p-5" style={{ animationDelay: `${i * 80}ms` }}>
          <div className={`skeleton shrink-0 ${art ? "h-28 w-28" : "h-14 w-14 rounded-full"}`} />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-6 w-2/3" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonSleeves({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-fade-in space-y-2" style={{ animationDelay: `${i * 50}ms` }}>
          <div className="skeleton mr-[14%] aspect-square" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStatus({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-fade-in space-y-10" role="status" aria-label="Loading">
      {children}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
