import Link from "next/link";

export type DeskItem = { href: string; count: number | string; label: string; note: string; tone: "red" | "yellow" | "blue" | "green" | "glass" };

const DOT: Record<DeskItem["tone"], string> = { red: "bg-riso-red", yellow: "bg-riso-yellow", blue: "bg-riso-blue", green: "bg-riso-green", glass: "bg-ink-faint" };

/** Things actually waiting for this member, as one slim row (only items with something in them are passed in). */
export function Desk({ items }: { items: DeskItem[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Waiting for you" className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex w-max gap-2">
        {items.map((d) => (
          <li key={d.href}>
            <Link href={d.href} title={d.note} className="flex min-h-[44px] items-center gap-2 rounded-full bg-paper-light px-4 text-[15px] font-semibold hover:bg-paper-bright active:scale-[0.97]">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${DOT[d.tone]}`} />
              <span className="font-bold tabular-nums">{d.count}</span> {d.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
