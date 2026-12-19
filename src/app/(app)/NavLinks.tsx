"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  people: <path d="M3 20c1-3.6 3.2-5 6-5s5 1.4 6 5M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M16 5a3.500 3.500 0 0 1 0 6.500M18 15.300c1.600.8 2.600 2.300 3 4.700" />,
  community: <path d="M3 6h18v12H3zM8 11.500h.01M16 11.500h.01M8.500 18l1.500-2.500h4l1.500 2.500" />,
  crate: <path d="M4 10h16v9H4zM6 7h12M8 4h8" />,
  taste: <path d="M5 19v-6M10 19V5M15 19v-9M20 19v-4" />,
  chats: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
};

const LINKS = [
  { href: "/matches", label: "Your People", short: "People", icon: "people", hint: "who's in tune" },
  { href: "/community", label: "Community", short: "Community", icon: "community", hint: "swap songs, start fights" },
  { href: "/playlists", label: "Crate", short: "Crate", icon: "crate", hint: "your playlists" },
  { href: "/taste", label: "Taste", short: "Taste", icon: "taste", hint: "liner notes" },
  { href: "/connections", label: "Chats", short: "Chats", icon: "chats", hint: "talk it out" },
];

/** A small pulsing dot while the page a link points to is loading (must sit inside the Link). */
function Pending({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`inline-block h-1.5 w-1.5 rounded-full bg-riso-red transition-opacity duration-200 ${pending ? "animate-pulse opacity-100" : "opacity-0"} ${className}`}
    />
  );
}

export function NavLinks({ variant, badge, communityBadge = 0 }: { variant: "side" | "bottom"; badge: number; communityBadge?: number }) {
  const path = usePathname();
  // Chats: pending requests. Community: Exquisite Corpse games where it's your turn.
  const countFor = (icon: string) => (icon === "chats" ? badge : icon === "community" ? communityBadge : 0);
  const titleFor = (icon: string, n: number) => (icon === "community" ? `Your turn in ${n} game${n === 1 ? "" : "s"}` : `${n} pending request${n === 1 ? "" : "s"}`);
  const isActive = (href: string) =>
    path === href || path.startsWith(href + "/") || (href === "/connections" && path.startsWith("/chat/"));

  if (variant === "side") {
    return (
      <ul className="space-y-1">
        {LINKS.map((l) => {
          const active = isActive(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                title={l.hint}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] items-center gap-3 rounded-full px-4 text-[18px] font-semibold active:scale-[0.98] ${active ? "bg-ink/10 text-ink" : "text-ink-muted hover:bg-ink/5 hover:text-ink"}`}
              >
                <svg viewBox="0 0 24 24" className={`h-[22px] w-[22px] ${active ? "text-riso-red" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[l.icon]}
                </svg>
                {l.label}
                <Pending />
                {countFor(l.icon) > 0 && (
                  <span title={titleFor(l.icon, countFor(l.icon))} className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-riso-yellow px-1.5 text-[14px] font-bold text-vinyl">
                    {countFor(l.icon)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="grid grid-cols-5">
      {LINKS.map((l) => {
        const active = isActive(l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex flex-col items-center gap-0.5 py-2 text-[12px] font-semibold transition-colors duration-300 ${active ? "text-riso-red" : "text-ink-soft"}`}
            >
              <Pending className="absolute right-[30%] top-2" />
              <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-300 ease-out ${active ? "bg-riso-red/15" : "group-hover:bg-ink/5"}`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[l.icon]}
                </svg>
                {countFor(l.icon) > 0 && (
                  <span
                    title={titleFor(l.icon, countFor(l.icon))}
                    className="absolute -top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-riso-yellow px-1 text-[13px] font-bold text-vinyl"
                  >
                    {countFor(l.icon)}
                  </span>
                )}
              </span>
              {l.short}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
