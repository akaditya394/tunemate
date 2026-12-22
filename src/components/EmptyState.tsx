import Link from "next/link";
import { Weave } from "./Weave";

/** Nothing here yet: what's missing, why, and the way to fix it, beside tiles of pattern where the covers will go. */
export function EmptyState({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="sheet flex flex-wrap items-center justify-between gap-x-12 gap-y-8 px-6 py-8 sm:px-10 sm:py-12">
      <div className="min-w-0 max-w-[52ch]">
        <h2 className="display text-[41px] sm:text-[55px]">{title}</h2>
        <p className="mt-3 text-[17px] leading-snug text-ink-soft">{body}</p>
        {href && cta && (
          <Link href={href} className="btn-primary mt-6">
            {cta}
          </Link>
        )}
      </div>
      <div className="hidden items-end gap-3 md:flex" aria-hidden>
        {["h-28 w-28", "h-20 w-20", "h-14 w-14"].map((s, i) => (
          <span key={s} className={`block ${s}`}>
            <Weave seed={title + i} cols={8} rows={4} />
          </span>
        ))}
      </div>
    </div>
  );
}
