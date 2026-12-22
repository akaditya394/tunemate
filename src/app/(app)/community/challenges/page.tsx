import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getChallenges } from "@/server/services/feeds";
import type { ChallengeSummary } from "@tunemate/core/api/community";
import { deleteChallenge } from "@/app/actions/community";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CommunityTabs } from "../CommunityTabs";
import { CreateChallengeForm } from "./CreateChallengeForm";

const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
function left(iso: string) {
  const h = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 3600_000));
  return h >= 48 ? `${Math.round(h / 24)} days left` : h >= 1 ? `${h}h left` : "closing soon";
}

export default async function ChallengesPage() {
  const data = await getChallenges(await requireUser());
  const { active, upcoming, past, isAdmin: admin } = data;
  const entered = new Set(data.entered);
  const count = (c: ChallengeSummary) => c.entries;
  const completed = past.filter((c) => entered.has(c.id)).length + active.filter((c) => entered.has(c.id)).length;

  return (
    <div className="space-y-12">
      <DiscoverHeader page="challenges"
        lines={["Five songs,","no more"]}
        standfirst="A new prompt every week. Answer it with exactly five songs from your playlists, then see how everyone else did."
      />
      <CommunityTabs />

      <p className="max-w-[60ch] text-[17px] text-ink-soft">
        You&apos;ve entered {completed === 1 ? "one" : completed}. Members have sent in {data.entriesAllTime} {data.entriesAllTime === 1 ? "entry" : "entries"} so far.
      </p>

      <section>
        <h2 className="display mb-4 text-[26px] sm:text-[32px]">Open now</h2>
        {active.length ? (
          <ul className="grid gap-6">
            {active.map((c, i) => (
              <li key={c.id} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                <Link
                  href={`/community/challenges/${c.id}`}
                  className="sheet group block p-5 transition-colors duration-200 hover:bg-paper-dark sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3 text-[16px] text-ink-muted">
                    <span>{left(c.ends_at)}</span>
                    {entered.has(c.id) && <span className="rounded-full bg-accent px-2.5 py-0.5 text-[15px] font-bold text-accent-on">You&apos;re in</span>}
                  </div>
                  <h3 className="display mt-2 break-words text-[30px] sm:text-[42px]">{c.title}</h3>
                  {c.description && <p className="mt-2 max-w-[52ch] text-[17px] leading-snug text-ink-soft">{c.description}</p>}
                  <div className="mt-6 flex items-end justify-between gap-6">
                    <span className="grid max-w-[420px] flex-1 grid-cols-5 gap-2" aria-hidden>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className="grid aspect-square place-items-center rounded-art bg-ink/10 text-[18px] font-bold text-ink-muted transition-transform duration-300 group-hover:-translate-y-1" style={{ transitionDelay: `${n * 40}ms` }}>
                          {n}
                        </span>
                      ))}
                    </span>
                    <span className="shrink-0 text-[17px] font-semibold">
                      {count(c)} {count(c) === 1 ? "entry" : "entries"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Between rounds" body="No challenge is open right now. The next one starts soon." />
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="display mb-4 text-[26px] sm:text-[32px]">Coming up</h2>
          <ul className="flex flex-wrap gap-2">
            {upcoming.slice(0, 50).map((c) => (
              <li key={c.id} className="chip gap-2 py-1">
                <span className="font-semibold">{c.title ?? "Next prompt is a surprise"}</span> <span className="font-normal text-ink-muted">opens {fmt(c.starts_at)}</span>
                {admin && <ConfirmAction label="×" confirm="Delete?" action={deleteChallenge.bind(null, c.id)} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="display mb-4 text-[26px] sm:text-[32px]">Past challenges</h2>
          <ul className="divide-y divide-ink">
            {past.map((c) => (
              <li key={c.id}>
                <Link href={`/community/challenges/${c.id}`} className="flex items-center gap-3 py-3 transition-colors duration-200 hover:bg-ink/[0.05]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[18px] font-bold">{c.title}</span>
                    <span className="text-[15px] text-ink-muted">
                      {fmt(c.starts_at)} – {fmt(c.ends_at)}, {count(c)} {count(c) === 1 ? "entry" : "entries"}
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
          <h2 className="headline text-[21px]">New challenge</h2>
          <p className="mb-4 text-[15px] text-ink-muted">Only admins see this. It appears for everyone when its start date arrives.</p>
          <CreateChallengeForm />
        </section>
      )}
    </div>
  );
}
