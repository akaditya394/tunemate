import Link from "next/link";

export type DeskItem = { href: string; count: number | string; label: string; note: string };

/** Things actually waiting for this member, as one row of chips (only items with something in them are passed in). */
export function Desk({ items }: { items: DeskItem[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Waiting for you" className="no-scrollbar -mx-4 min-w-0 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex w-max gap-2">
        {items.map((d) => (
          <li key={d.href}>
            <Link href={d.href} title={d.note} className="chip gap-1.5">
              <span className="font-extrabold tabular-nums">{d.count}</span>
              {d.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
