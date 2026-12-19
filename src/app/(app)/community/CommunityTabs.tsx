"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const COMMUNITY_SECTIONS = [
  { href: "/community/mixtapes", label: "Mixtapes" },
  { href: "/community/today", label: "Song of the Day" },
  { href: "/community/challenges", label: "5-Song Challenge" },
  { href: "/community/takes", label: "Hot Takes" },
  { href: "/community/bins", label: "Dusty Bins" },
  { href: "/community/corpse", label: "Exquisite Corpse" },
  { href: "/community/weekly", label: "TuneMate Weekly" },
] as const;

/** Section switcher shown at the top of every community page. */
export function CommunityTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Community sections" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto md:flex-wrap px-1 pb-1">
      <Link
        href="/community"
        aria-current={path === "/community" ? "page" : undefined}
        className={`chip min-h-[38px] shrink-0 px-4 text-[14px] font-semibold transition-colors duration-100 ${path === "/community" ? "border-ink bg-ink text-paper-light" : "hover:bg-ink/20"}`}
      >
        All
      </Link>
      {COMMUNITY_SECTIONS.map((s) => {
        const active = path.startsWith(s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={active ? "page" : undefined}
            className={`chip min-h-[38px] shrink-0 px-4 text-[14px] font-semibold transition-colors duration-100 ${active ? "border-ink bg-ink text-paper-light" : "hover:bg-ink/20"}`}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
