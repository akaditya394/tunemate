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

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col md:flex-row">
      {/* Desktop sidebar: a zine's table of contents */}
      {/* Tightens up on short windows, and scrolls as a last resort, so the credits are always reachable. */}
      <aside className="scroll-thin sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 overflow-y-auto border-r-[1.5px] border-ink px-6 py-7 md:flex glass-nav dark:border-r [@media(max-height:820px)]:gap-5 [@media(max-height:820px)]:py-5">
        <div>
          <Link href="/matches">
            <Logo className="text-lg" />
          </Link>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">Contents</p>
        </div>
        <NavLinks variant="side" badge={incoming ?? 0} communityBadge={myTurns ?? 0} />
        <ThemeToggle withLabel className="mt-auto -mb-3" />
        <Link href="/profile" className="group flex items-center gap-3">
          <Avatar url={profile?.avatar_url} name={profile?.display_name ?? "You"} seed={user.id} className="h-10 w-10" />
          <div className="min-w-0">
            <div className="truncate font-semibold group-hover:text-riso-red">{profile?.display_name ?? "You"}</div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Profile & privacy</div>
          </div>
        </Link>
        <Credits className="-mt-3 border-t-[1.5px] border-dashed border-ink/30 pt-4 text-[10px]" />
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b-[1.5px] border-ink bg-paper/95 px-4 py-3 backdrop-blur md:hidden glass-bar dark:border-b dark:shadow-[inset_0_-1px_0_rgb(255_255_255/0.06)]">
        <Link href="/matches">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
        <ThemeToggle />
        <Link href="/profile" aria-label="Profile">
          <Avatar url={profile?.avatar_url} name={profile?.display_name ?? "You"} seed={user.id} className="h-8 w-8 text-xs" />
        </Link>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-10">{children}</main>

      {/* Mobile tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t-[1.5px] border-ink bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden glass-bar dark:border-t dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
        <NavLinks variant="bottom" badge={incoming ?? 0} communityBadge={myTurns ?? 0} />
      </nav>
    </div>
  );
}
