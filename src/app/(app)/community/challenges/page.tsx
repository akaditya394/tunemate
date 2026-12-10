import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/community/server";
import { deleteChallenge } from "@/app/actions/community";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../CommunityTabs";
import { CreateChallengeForm } from "./CreateChallengeForm";

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  challenge_submissions: { count: number }[];
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
function left(iso: string) {
  const h = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 3600_000));
  return h >= 48 ? `${Math.round(h / 24)} days left` : h >= 1 ? `${h}h left` : "closing soon";
}

export default async function ChallengesPage() {
  const { supabase, user } = await requireUser();
  const [{ data }, { data: mine }, admin] = await Promise.all([
    supabase.from("challenges").select("id, title, description, starts_at, ends_at, challenge_submissions(count)").order("starts_at", { ascending: false }).limit(200).returns<Challenge[]>(),
    supabase.from("challenge_submissions").select("challenge_id").eq("user_id", user.id),
    isAdmin(supabase, user.id),
  ]);
  const now = Date.now();
  const entered = new Set((mine ?? []).map((m) => m.challenge_id));
  const all = data ?? [];
  const active = all.filter((c) => Date.parse(c.starts_at) <= now && Date.parse(c.ends_at) > now).reverse();
  const upcoming = all.filter((c) => Date.parse(c.starts_at) > now).reverse();
  const past = all.filter((c) => Date.parse(c.ends_at) <= now);
  const count = (c: Challenge) => c.challenge_submissions[0]?.count ?? 0;
  const completed = past.filter((c) => entered.has(c.id)).length + active.filter((c) => entered.has(c.id)).length;

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        kicker="Community · The 5-song challenge"
        title={
          <>
            Five songs. <span className="text-riso-red">No more.</span>
          </>
        }
        standfirst="A new prompt every week. Answer it with exactly five songs from your playlists, then see how everyone else did."
        scribble="choose wisely"
      />
      <CommunityTabs />

      <div className="grid grid-cols-3 gap-3">
        {[
          { n: active.length, l: "Open now" },
          { n: completed, l: "You've entered" },
          { n: all.reduce((s, c) => s + (Date.parse(c.starts_at) <= now ? count(c) : 0), 0), l: "Entries, all time" },
        ].map((s) => (
          <div key={s.l} className="sheet p-3 text-center">
            <p className="headline text-[36px] leading-none">{s.n}</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{s.l}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="label">Open now</h2>
        {active.length ? (
          <ul className="grid gap-5 md:grid-cols-2">
            {active.map((c, i) => (
              <li key={c.id} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                <Link
                  href={`/community/challenges/${c.id}`}
                  className={`group relative block overflow-hidden rounded-[6px] border-[1.5px] border-ink p-5 shadow-[4px_4px_0_rgb(var(--rule))] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[7px_7px_0_rgb(var(--rule))] ${i % 2 ? "bg-riso-blue text-cream" : "bg-riso-yellow"}`}
                >
                  <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden />
                  <div className="relative flex items-start justify-between gap-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">{left(c.ends_at)}</span>
                    {entered.has(c.id) && <span className="-rotate-6 rounded-full border-[1.5px] border-current px-2 font-mono text-[10px] font-bold uppercase">You&apos;re in ✓</span>}
                  </div>
                  <h3 className="headline relative mt-3 text-[34px] leading-[0.95]">{c.title}</h3>
                  {c.description && <p className="relative mt-2 font-serif text-[16px] italic leading-snug opacity-90">{c.description}</p>}
                  <div className="relative mt-5 flex items-center justify-between">
                    <div className="flex gap-1" aria-hidden>
                      {[0, 1, 2, 3, 4].map((n) => (
                        <span key={n} className="grid h-7 w-7 place-items-center rounded-full border-[1.5px] border-current font-mono text-[11px] font-bold transition-transform duration-300 group-hover:-translate-y-0.5" style={{ transitionDelay: `${n * 40}ms` }}>
                          {n + 1}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                      {count(c)} {count(c) === 1 ? "entry" : "entries"} →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Between rounds" body="No challenge is open right now. The next one starts soon." scribble="intermission" />
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="label">Coming up</h2>
          <ul className="flex flex-wrap gap-2">
            {upcoming.slice(0, admin ? 50 : 1).map((c) => (
              <li key={c.id} className="chip gap-2 border-dashed py-1">
                <span className="font-semibold">{admin ? c.title : "Next prompt is a surprise"}</span> · opens {fmt(c.starts_at)}
                {admin && <ConfirmAction label="×" confirm="Delete?" action={deleteChallenge.bind(null, c.id)} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="label">Past challenges</h2>
          <ul className="sheet divide-y-[1.5px] divide-ink/20">
            {past.map((c) => (
              <li key={c.id}>
                <Link href={`/community/challenges/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors duration-200 hover:bg-riso-yellow/30">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {fmt(c.starts_at)} – {fmt(c.ends_at)} · {count(c)} {count(c) === 1 ? "entry" : "entries"}
                    </span>
                  </span>
                  {entered.has(c.id) && <span className="chip shrink-0">entered</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {admin && (
        <section className="sheet p-5">
          <h2 className="headline text-2xl">New challenge</h2>
          <p className="mb-4 font-serif text-[15px] italic text-ink-muted">Only admins see this. It appears for everyone when its start date arrives.</p>
          <CreateChallengeForm />
        </section>
      )}
    </div>
  );
}
