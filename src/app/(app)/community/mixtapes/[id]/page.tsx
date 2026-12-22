import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { isUuid } from "@tunemate/core/validate";
import { getMixtape } from "@/server/services/mixtapes";
import { authorOf } from "@tunemate/core/api/community";
import { countBy, themeOf } from "@tunemate/core/community/shared";
import { ago } from "@tunemate/core/format";
import { deleteMixtape } from "@/app/actions/community";
import { SongRow, Byline } from "@/components/community/SongCard";
import { ReactionBar } from "@/components/community/ReactionBar";
import { ConfirmAction } from "@/components/community/ConfirmAction";
import { Light } from "@/components/Light";
import { Frame } from "@/components/Frame";
import { glowVars, tapeGlow } from "@/lib/inks";
import { RecipientPanel } from "./RecipientPanel";

export default async function MixtapePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ctx = await requireUser();
  const { user } = ctx;
  const detail = await getMixtape(ctx, id);
  if (!detail) notFound();
  const { tape, recipients, reactions, isCreator, mine } = detail;
  const author = (uid: string) => authorOf(detail.authors, uid);
  const tracks = detail.tracks;
  const t = themeOf(tape.theme);
  const list = tracks;
  const long = tape.title.length > 18;

  return (
    <div className="space-y-12">
      <header className="stock bleed top pb-10" style={glowVars(tapeGlow(tape.theme))}>
        <Light left={list[0]?.art_url} right={list[1]?.art_url} />
        <Link href="/community/mixtapes" className="link text-[16px]">
          All mixtapes
        </Link>
        <div className="mt-6 flex flex-wrap items-end gap-x-9 gap-y-6">
          <div className="grid w-48 grid-cols-2 overflow-hidden rounded-art shadow-art sm:w-64" aria-hidden>
            {list.slice(0, 4).map((s) => (
              <Frame key={s.position} url={s.art_url} seed={s.title + s.artist} label={s.title} className="!rounded-none" />
            ))}
          </div>
          <div className="min-w-0 flex-1 basis-[320px]">
            <p className="text-[17px] text-ink-soft">{t.label}</p>
            <h1 className={`display mt-1 break-words ${long ? "text-[34px] sm:text-[48px]" : "text-[44px] sm:text-[72px]"}`}>{tape.title}</h1>
            <Byline author={author(tape.creator_id)} when={ago(tape.created_at)} className="mt-3" />
            {tape.description && <blockquote className="mt-4 max-w-[56ch] whitespace-pre-line text-[18px] leading-snug sm:text-[20px]">{tape.description}</blockquote>}
          </div>
        </div>
      </header>

      <ol aria-label="Songs, in order" data-queue>
        {list.map((s, i) => {
          const rx = reactions.filter((r) => r.position === s.position);
          return (
            <li key={s.position} className="grid animate-fade-up items-center gap-x-6 gap-y-1 py-1.5 md:grid-cols-[minmax(0,1fr)_auto]" style={{ animationDelay: `${Math.min(i, 9) * 40}ms` }}>
              <SongRow song={s} index={i} />
              <div className="pl-9 md:pl-0">
                <ReactionBar kind="mixtape" targetId={id} position={s.position} counts={countBy(rx)} mine={rx.find((r) => r.user_id === user.id)?.emoji ?? null} compact />
              </div>
            </li>
          );
        })}
      </ol>

      {mine && (
        <RecipientPanel mixtapeId={id} creatorName={author(tape.creator_id).display_name} saved={mine.saved} response={mine.response} />
      )}

      {isCreator && (
        <section className="sheet p-5">
          <h2 className="headline mb-4 text-[28px]">Sent to</h2>
          <ul className="space-y-4">
            {recipients.map((r) => (
              <li key={r.recipient_id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Byline author={author(r.recipient_id)} />
                  <span className="text-[15px] text-ink-muted">
                    {r.seen_at ? `Opened ${ago(r.seen_at)}` : "Not opened yet"}
                    {r.saved ? ", and they kept it" : ""}
                  </span>
                </div>
                {r.response && <p className="border-l-2 border-ink pl-3 text-[18px]">“{r.response}”</p>}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-ink/30 pt-3 text-right">
            <ConfirmAction label="Delete this mixtape" confirm="Delete it for everyone?" action={deleteMixtape.bind(null, id)} redirectTo="/community/mixtapes" />
          </div>
        </section>
      )}

      {!mine && !isCreator && (
        <p className="text-[16px] text-ink-muted">
          Kept by {recipients.filter((r) => r.saved).map((r) => author(r.recipient_id).display_name).join(", ") || "someone"}.
        </p>
      )}
    </div>
  );
}
