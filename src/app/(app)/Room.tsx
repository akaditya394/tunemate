"use client";

import { usePathname } from "next/navigation";
import type { Room as RoomName } from "@tunemate/core/tokens/stage";

const ROOMS: [prefix: string, room: RoomName][] = [
  ["/community", "discover"],
  ["/playlists", "songs"],
  ["/taste", "taste"],
  ["/connections", "chats"],
  ["/chat", "chats"],
  ["/profile", "me"],
];

/** Prints everything inside in the current room's two inks (see [data-room] in tailwind.config.ts). */
export function Room({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const room = ROOMS.find(([p]) => path === p || path.startsWith(`${p}/`))?.[1] ?? "people";
  return (
    <div data-room={room} className="flex min-h-dvh flex-col bg-paper text-ink">
      {children}
    </div>
  );
}
