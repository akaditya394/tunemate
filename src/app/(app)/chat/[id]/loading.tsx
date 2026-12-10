export default function Loading() {
  return (
    <div className="flex h-[calc(100dvh-12rem)] animate-fade-in flex-col md:h-[calc(100dvh-5.5rem)]" role="status" aria-label="Loading conversation">
      <div className="flex items-center gap-3 border-b-[1.5px] border-ink pb-3">
        <div className="skeleton h-11 w-11 rounded-full" />
        <div className="space-y-2">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton h-3 w-20" />
        </div>
      </div>
      <div className="flex-1 space-y-4 py-6">
        {["w-2/5", "ml-auto w-1/3", "w-1/2", "ml-auto w-72 h-24", "w-1/4"].map((c, i) => (
          <div key={i} className={`skeleton h-10 rounded-[18px] ${c}`} style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>
      <div className="skeleton h-14 rounded-[24px]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
