import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { loadAuthors, unknownAuthor } from "@/lib/community/server";
import { countBy, themeOf, type SongSnap } from "@tunemate/core/community/shared";
import { ago } from "@tunemate/core/format";
import { deleteMixtape } from "@/app/actions/community";
import { SongRow, Byline } from "@/components/community/SongCard";
import { ReactionBar } from "@/components/community/ReactionBar";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { CoverArt } from "@/components/Art";
import { RecipientPanel } from "./RecipientPanel";
import { JCard } from "@/components/community/JCard";
import { ArtGlow } from "@/components/ArtGlow";

type Track = SongSnap & { position: number };

export default async function MixtapePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();

  const { data: tape } = await supabase.from("mixtapes").select("id, creator_id, title, description, theme, created_at").eq("id", id).maybeSingle();
  if (!tape) notFound();
  const [{ data: tracks }, { data: recipients }, { data: reactions }] = await Promise.all([
    supabase.from("mixtape_tracks").select("position, track_id, title, artist, art_url, url").eq("mixtape_id", id).order("position").returns<Track[]>(),
    supabase.from("mixtape_recipients").select("recipient_id, sent_at, seen_at, saved, response, responded_at").eq("mixtape_id", id),
    supabase.from("mixtape_reactions").select("position, user_id, emoji").eq("mixtape_id", id),
  ]);

  const isCreator = tape.creator_id === user.id;
  const mine = recipients?.find((r) => r.recipient_id === user.id) ?? null;
  // Opening it marks it as played.
  if (mine && !mine.seen_at) {
    await supabase.from("mixtape_recipients").update({ seen_at: new Date().toISOString() }).eq("mixtape_id", id).eq("recipient_id", user.id);
  }

  const authors = await loadAuthors(user.id, [tape.creator_id, ...(recipients ?? []).map((r) => r.recipient_id)]);
  const author = (uid: string) => authors.get(uid) ?? unknownAuthor(uid);
  const t = themeOf(tape.theme);
  const list = tracks ?? [];
  const half = Math.ceil(list.length / 2);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <Link href="/community/mixtapes" className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-riso-red">
        ← All mixtapes
      </Link>

      <div className="relative grid items-start gap-6 md:grid-cols-[240px_1fr] md:gap-8">
      <ArtGlow url={list.find((s) => s.art_url)?.art_url} x="10%" y="30%" />
      <JCard title={tape.title} theme={tape.theme} from={isCreator ? "you" : author(tape.creator_id).display_name} covers={list} className="relative mx-auto w-full max-w-[260px] rotate-[-2deg] animate-reveal md:mx-0" />
      {/* The tape */}
      <header className={`relative overflow-hidden rounded-[14px] border-[1.5px] border-ink p-4 shadow-[5px_5px_0_rgb(var(--rule))] sm:p-6 ${t.bg}`}>
        <div className="halftone pointer-events-none absolute inset-0 opacity-25" aria-hidden />
        <div className="relative rounded-[6px] border-[1.5px] border-ink bg-cream p-4 text-vinyl sm:p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-vinyl/60">
            {t.emoji} {t.label}
          </p>
          <h1 className="mt-1 break-words font-hand text-[44px] font-bold leading-[0.95] sm:text-[56px]">{tape.title}</h1>
          <div className="mt-4 flex items-center gap-3 rounded-full border-[1.5px] border-vinyl bg-vinyl px-3 py-2">
            <span className="grid h-10 w-10 shrink-0 animate-spin-slow place-items-center rounded-full border-[3px] border-cream/80" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-cream/80" />
            </span>
            <div className="flex flex-1 justify-center -space-x-2 overflow-hidden">
              {list.slice(0, 6).map((s) => (
                <CoverArt key={s.position} url={s.art_url} seed={s.title + s.artist} className="h-9 w-9 rounded-[2px] border border-cream" />
              ))}
            </div>
            <span className="grid h-10 w-10 shrink-0 animate-spin-slow place-items-center rounded-full border-[3px] border-cream/80" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-cream/80" />
            </span>
          </div>
        </div>
        <div className={`relative mt-3 flex flex-wrap items-center justify-between gap-2 ${t.fg}`}>
          <Byline author={author(tape.creator_id)} when={ago(tape.created_at)} />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">{list.length} tracks</span>
        </div>
      </header>
      </div>

      {tape.description && (
        <blockquote className="relative border-l-4 border-riso-red pl-5 font-serif text-[19px] italic leading-snug">
          {tape.description}
          <footer className="mt-2 font-hand text-xl not-italic text-riso-blue">— {isCreator ? "you" : author(tape.creator_id).display_name}</footer>
        </blockquote>
      )}

      <section className="space-y-6">
        {[list.slice(0, half), list.slice(half)].map((side, si) =>
          side.length ? (
        <div key={si}>
        <div className="mb-2 flex items-center gap-3">
          <span className="grid h-7 w-7 place-items-center rounded-full border-[1.5px] border-ink font-display text-sm">{si ? "B" : "A"}</span>
          <h2 className="eyebrow">Side {si ? "B" : "A"}</h2>
          <span className="rule-dashed flex-1 opacity-30" aria-hidden />
        </div>
        <ol className="sheet divide-y-[1.5px] divide-dashed divide-ink/30">
          {side.map((s, j) => {
            const i = si ? half + j : j;
            const rx = (reactions ?? []).filter((r) => r.position === s.position);
            return (
              <li key={s.position} className="animate-fade-up p-3 transition-colors duration-200 hover:bg-ink/[0.03] sm:p-4" style={{ animationDelay: `${Math.min(i, 9) * 40}ms` }}>
                <SongRow song={s} index={i}>
                  <div className="mt-1.5">
                    <ReactionBar kind="mixtape" targetId={id} position={s.position} counts={countBy(rx)} mine={rx.find((r) => r.user_id === user.id)?.emoji ?? null} compact />
                  </div>
                </SongRow>
              </li>
            );
          })}
        </ol>
        </div>
          ) : null,
        )}
      </section>

      {mine && (
        <RecipientPanel mixtapeId={id} creatorName={author(tape.creator_id).display_name} saved={mine.saved} response={mine.response} />
      )}

      {isCreator && (
        <section className="sheet p-5">
          <h2 className="label">Sent to</h2>
          <ul className="space-y-4">
            {(recipients ?? []).map((r) => (
              <li key={r.recipient_id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Byline author={author(r.recipient_id)} />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {r.seen_at ? `Played ${ago(r.seen_at)}` : "Not played yet"}
                    {r.saved ? " · on their shelf" : ""}
                  </span>
                </div>
                {r.response && <p className="rounded-[10px] rounded-tl-[2px] border-[1.5px] border-ink bg-paper px-3 py-2 font-serif text-[16px] italic">“{r.response}”</p>}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t-[1.5px] border-dashed border-ink/30 pt-3 text-right">
            <ConfirmAction label="Delete this mixtape" confirm="Delete it for everyone?" action={deleteMixtape.bind(null, id)} redirectTo="/community/mixtapes" />
          </div>
        </section>
      )}

      {!mine && !isCreator && (
        <p className="text-center font-serif text-[15px] italic text-ink-muted">
          This tape sits on {(recipients ?? []).filter((r) => r.saved).map((r) => author(r.recipient_id).display_name).join(", ") || "someone"}&apos;s shelf.
        </p>
      )}
    </div>
  );
}
