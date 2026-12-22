"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const COMMUNITY_SECTIONS = [
  { href: "/community/mixtapes", label: "Mixtapes" },
  { href: "/community/today", label: "Song of the Day" },
  { href: "/community/takes", label: "Hot Takes" },
  { href: "/community/challenges", label: "Five-Song Challenge" },
  { href: "/community/bins", label: "Dusty Bins" },
  { href: "/community/corpse", label: "Exquisite Corpse" },
  { href: "/community/weekly", label: "Weekly" },
] as const;

/** Section switcher under every Discover page's header. */
export function CommunityTabs() {
  const path = usePathname();
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // On a phone, bring the current section into view without moving the page.
    const el = row.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (el && row.current) row.current.parentElement!.scrollLeft = el.offsetLeft - 16;
  }, [path]);
  return (
    <nav aria-label="Discover sections" className="no-scrollbar relative -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul ref={row} className="flex w-max gap-2 md:w-auto md:flex-wrap">
        {[{ href: "/community", label: "All" }, ...COMMUNITY_SECTIONS].map((s) => {
          const active = s.href === "/community" ? path === s.href : path.startsWith(s.href);
          return (
            <li key={s.href} className="shrink-0">
              <Link href={s.href} aria-current={active ? "page" : undefined} className={`chip min-h-[38px] text-[15px] ${active ? "chip-on" : ""}`}>
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
