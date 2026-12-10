"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const COMMUNITY_SECTIONS = [
  { href: "/community/mixtapes", label: "Mixtapes", emoji: "📼" },
  { href: "/community/today", label: "Song of the Day", emoji: "☀️" },
  { href: "/community/challenges", label: "5-Song Challenge", emoji: "🖐️" },
  { href: "/community/takes", label: "Hot Takes", emoji: "🌶️" },
  { href: "/community/bins", label: "Dusty Bins", emoji: "📦" },
  { href: "/community/corpse", label: "Exquisite Corpse", emoji: "✂️" },
  { href: "/community/weekly", label: "TuneMate Weekly", emoji: "🗞️" },
] as const;

/** Section switcher shown at the top of every community page. */
export function CommunityTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Community sections" className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      <Link
        href="/community"
        aria-current={path === "/community" ? "page" : undefined}
        className={`chip shrink-0 gap-1 py-1 text-[11px] font-semibold transition-colors duration-200 ${path === "/community" ? "border-ink bg-ink text-paper-light" : "hover:bg-riso-yellow/50"}`}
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
            className={`chip shrink-0 gap-1 py-1 text-[11px] font-semibold transition-colors duration-200 ${active ? "border-ink bg-ink text-paper-light" : "hover:bg-riso-yellow/50"}`}
          >
            <span aria-hidden>{s.emoji}</span> {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
