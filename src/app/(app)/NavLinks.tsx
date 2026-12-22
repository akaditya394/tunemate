"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/matches", label: "People", hint: "Who's in tune with you", icon: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.6-3.300 3.200-5 6.500-5s5.900 1.700 6.500 5M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.900c1.900.8 3.100 2.300 3.500 4.600" },
  { href: "/community", label: "Discover", hint: "Swap songs, start fights", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.800 8.200l-2.200 5.400-5.400 2.200 2.200-5.400z" },
  { href: "/playlists", label: "Playlists", hint: "The songs you're matched on", icon: "M4 6.500h11M4 11.500h11M4 16.500h6M18 17.500V8l3 1.500M18 17.500a2.200 2.200 0 1 1-4.400 0 2.200 2.200 0 0 1 4.400 0z" },
  { href: "/taste", label: "Taste", hint: "Your musical DNA", icon: "M5 20v-6M10 20V5M15 20v-9M20 20V8" },
  { href: "/connections", label: "Chats", hint: "Talk it out", icon: "M4 5.500h16v11h-9L6.500 20v-3.500H4z" },
];

/** The label pulses while the page it points to is loading (must sit inside the Link). */
function Word({ children }: { children: string }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "animate-pulse" : ""}>{children}</span>;
}

export function NavLinks({ variant, badge, communityBadge = 0 }: { variant: "top" | "bottom"; badge: number; communityBadge?: number }) {
  const path = usePathname();
  // Chats: pending requests. Discover: Exquisite Corpse games where it's your turn.
  const countFor = (href: string) => (href === "/connections" ? badge : href === "/community" ? communityBadge : 0);
  const titleFor = (href: string, n: number) => (href === "/community" ? `Your turn in ${n} game${n === 1 ? "" : "s"}` : `${n} pending request${n === 1 ? "" : "s"}`);
  const isActive = (href: string) => path === href || path.startsWith(href + "/") || (href === "/connections" && path.startsWith("/chat/")) || (href === "/matches" && path.startsWith("/u/"));
  const top = variant === "top";

  return (
    <ul className={top ? "flex items-center gap-1 lg:gap-3" : "grid grid-cols-5"}>
      {LINKS.map((l) => {
        const active = isActive(l.href);
        const n = countFor(l.href);
        const count = n > 0 && (
          <span title={titleFor(l.href, n)} className="grid h-[18px] min-w-[18px] place-items-center bg-ink px-1 text-[12px] font-bold leading-none text-paper">
            {n}
          </span>
        );
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              data-tab={l.label.toLowerCase()}
              title={l.hint}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center justify-center whitespace-nowrap ${top ? "min-h-[44px] gap-1.5 px-3 text-[16px] font-bold" : "h-[60px] flex-col gap-0.5 text-[12px] font-semibold"} ${active ? "bg-accent text-accent-on" : "text-ink-soft hover:text-ink"}`}
            >
              {!top && (
                <span className="relative">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={l.icon} />
                  </svg>
                  {n > 0 && <span className="absolute -right-3 -top-1.5">{count}</span>}
                </span>
              )}
              <Word>{l.label}</Word>
              {top && count}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
