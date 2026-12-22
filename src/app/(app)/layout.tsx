import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/Art";
import { NavLinks } from "./NavLinks";
import { Credits } from "@/components/Credits";
import { ThemeToggle } from "@/components/ThemeToggle";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, { count: incoming }, { count: myTurns }] = await Promise.all([
    supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).single(),
    supabase.from("connections").select("id", { count: "exact", head: true }).eq("addressee_id", user.id).eq("status", "pending"),
    // Exquisite Corpse games waiting on this member (the nudge that it's their turn).
    supabase.from("corpse_games").select("id", { count: "exact", head: true }).eq("current_user_id", user.id).eq("status", "active").gt("turn_deadline", new Date().toISOString()),
  ]);

  const name = profile?.display_name ?? "You";

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      {/* One bar for both sizes: the words move to the bottom of the screen on phones. */}
      <header className="topbar sticky top-0 z-30">
        <div className="mx-auto flex h-[var(--bar)] w-full max-w-[1360px] items-center gap-5 px-4 md:px-8">
          <Link href="/matches" className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="ml-6 hidden md:block">
            <NavLinks variant="top" badge={incoming ?? 0} communityBadge={myTurns ?? 0} />
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <Link href="/profile" aria-label="Your profile and privacy" title={name}>
              <Avatar url={profile?.avatar_url} name={name} seed={user.id} className="h-9 w-9 text-[15px]" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-[1360px] flex-1 px-4 pb-16 md:px-8 md:pb-24">{children}</main>

      <footer className="[main:has([data-chat])+&]:hidden border-t border-ink pb-[calc(58px+env(safe-area-inset-bottom))] md:pb-0">
        <Credits className="mx-auto w-full max-w-[1360px] px-4 py-6 md:px-8" />
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-accent bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
        <NavLinks variant="bottom" badge={incoming ?? 0} communityBadge={myTurns ?? 0} />
      </nav>
    </div>
  );
}
