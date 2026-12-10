"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  people: <path d="M16 11a4 4 0 1 0-8 0M3 20c1.5-3.5 5-5 9-5s7.5 1.5 9 5M12 7a3 3 0 1 1 0-.01" />,
  crate: <path d="M3 9h18v11H3zM6 9V4h4v5M11 9V3h4v6M16 9V5h3v4" />,
  taste: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  chats: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />,
  community: <path d="M3 7h18v12H3zM7 11h2v2H7zM15 11h2v2h-2zM10 16h4M8 7l2-3h4l2 3" />,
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
      <ol className="border-t-[1.5px] border-ink">
        {LINKS.map((l, i) => {
          const active = isActive(l.href);
          return (
            <li key={l.href} className="relative border-b-[1.5px] border-ink">
              <span
                aria-hidden
                className={`absolute -left-6 top-1/2 h-8 w-[3px] -translate-y-1/2 origin-left rounded-r-full bg-riso-red transition-transform duration-300 ease-out ${active ? "scale-x-100" : "scale-x-0"}`}
              />
              <Link href={l.href} aria-current={active ? "page" : undefined} className="group flex items-baseline gap-3 py-3 [@media(max-height:820px)]:py-2">
                <span className={`font-mono text-[11px] font-semibold transition-colors duration-300 ${active ? "text-riso-red" : "text-ink-muted"}`}>0{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`headline block text-[26px] transition-[color,transform] duration-300 ease-out ${active ? "translate-x-1 text-riso-red" : "group-hover:translate-x-1 group-hover:text-riso-red"}`}
                  >
                    {l.label} <Pending className="mb-1 align-middle" />
                  </span>
                  <span className="block font-serif text-[13px] italic text-ink-muted [@media(max-height:700px)]:hidden">{l.hint}</span>
                </span>
                {countFor(l.icon) > 0 && (
                  <span
                    title={titleFor(l.icon, countFor(l.icon))}
                    className="grid h-6 min-w-6 place-items-center self-center rounded-full border-[1.5px] border-ink bg-riso-yellow px-1.5 font-mono text-[11px] font-bold text-vinyl"
                  >
                    {countFor(l.icon)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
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
              className={`group relative flex flex-col items-center gap-0.5 py-2 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.1em] transition-colors duration-300 ${active ? "text-riso-red" : "text-ink-soft"}`}
            >
              <span
                aria-hidden
                className={`absolute inset-x-3 top-0 h-[3px] origin-center bg-riso-red transition-transform duration-300 ease-out ${active ? "scale-x-100" : "scale-x-0"}`}
              />
              <Pending className="absolute right-[30%] top-2" />
              <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-300 ease-out ${active ? "bg-riso-red/15" : "group-hover:bg-ink/5"}`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[l.icon]}
                </svg>
                {countFor(l.icon) > 0 && (
                  <span
                    title={titleFor(l.icon, countFor(l.icon))}
                    className="absolute -top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full border border-ink bg-riso-yellow px-1 text-[9px] font-bold text-vinyl"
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
