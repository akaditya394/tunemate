"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A titled row that scrolls sideways off the edge of the window. Arrows appear for a mouse when there's more. */
export function Shelf({ title, caption, action, children, id, className = "", queue = true }: { title: ReactNode; caption?: ReactNode; action?: ReactNode; children: ReactNode; id?: string; className?: string; queue?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  useEffect(() => {
    const el = row.current!;
    const look = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    look();
    el.addEventListener("scroll", look, { passive: true });
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", look);
      ro.disconnect();
    };
  }, []);
  const go = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.75, behavior: "smooth" });
  return (
    <section aria-labelledby={id} className={className}>
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          {caption && <p className="eyebrow mb-1.5">{caption}</p>}
          <h2 id={id} className="display text-[26px] sm:text-[32px]">
            {title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          {!(edge.start && edge.end) && (
            <span className="hidden items-center gap-1 md:flex">
              <button type="button" className="icon-btn border-2 border-ink" aria-label="Scroll back" disabled={edge.start} onClick={() => go(-1)}>
                <Chevron back />
              </button>
              <button type="button" className="icon-btn border border-ink" aria-label="Scroll on" disabled={edge.end} onClick={() => go(1)}>
                <Chevron />
              </button>
            </span>
          )}
        </div>
      </div>
      <ul ref={row} className="shelf mt-5 pb-1" {...(queue ? { "data-queue": "" } : {})}>
        {children}
      </ul>
    </section>
  );
}

export function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${back ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 5.500l6.500 6.500L9 18.500" />
    </svg>
  );
}
