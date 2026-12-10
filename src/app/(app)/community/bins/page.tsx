import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { binStatus, ensureBinsFresh, loadBin, parseFilters, type BinFilters } from "@/lib/bins/server";
import { BIN_CATEGORIES, MIN_POOL_USERS, binCategory, capitalise } from "@tunemate/core/bins/classify";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { SongRow } from "@/components/community/SongCard";
import { CommunityTabs } from "../CommunityTabs";
import { BinCard, UnkeepButton } from "./BinCard";

export const metadata = { title: "Dusty Bins" };

type SP = Record<string, string | string[] | undefined>;

const PARAM: Record<keyof BinFilters, string> = { category: "bin", genre: "genre", decade: "decade", language: "lang", artist: "artist", rarity: "rarity" };

function hrefWith(f: BinFilters, change: Partial<BinFilters>) {
  const next = { ...f, ...change };
  const q = new URLSearchParams();
  for (const k of Object.keys(PARAM) as (keyof BinFilters)[]) {
    const v = next[k];
    if (v !== null && v !== undefined && v !== "") q.set(PARAM[k], String(v));
  }
  const s = q.toString();
  return `/community/bins${s ? `?${s}` : ""}`;
}

/** A crate divider card: the bins are flipped through like a record shop's alphabet dividers. */
function Divider({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`relative flex shrink-0 items-center gap-1.5 rounded-t-[10px] border-[1.5px] border-b-0 border-ink px-3.5 pb-2.5 pt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition-[transform,background-color,color] duration-300 ease-out ${
        active ? "translate-y-0 bg-riso-yellow text-vinyl" : "translate-y-1.5 bg-paper-light text-ink-soft hover:translate-y-0.5 hover:text-ink dark:bg-white/[0.04]"
      }`}
    >
      {children}
    </Link>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`chip shrink-0 gap-1 py-1 text-[11px] font-semibold transition-colors duration-200 ${active ? "border-ink bg-ink text-paper-light" : "hover:bg-riso-yellow/50 dark:hover:bg-white/10"}`}
    >
      {children}
    </Link>
  );
}

export default async function DustyBinsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const view = sp.view === "kept" ? "kept" : "dig";

  const header = (
    <PageHeader
      kicker="Community · Dusty bins"
      title={
        <>
          Dig the <span className="text-riso-red">dusty bins</span>
        </>
      }
      standfirst="Songs that only one or two people on TuneMate have. Old records, deep cuts and artists nobody else has found yet. Owners stay anonymous."
      scribble="crate diggers only"
    />
  );
  const tabs = (
    <div className="flex items-center gap-2" role="tablist" aria-label="View">
      {(
        [
          ["dig", "/community/bins", "Dig"],
          ["kept", "/community/bins?view=kept", "My discoveries"],
        ] as const
      ).map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          role="tab"
          aria-selected={view === id}
          className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${view === id ? "text-riso-red underline decoration-2 underline-offset-4" : "text-ink-muted hover:text-ink"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );

  if (view === "kept") {
    const { data: kept } = await supabase
      .from("bin_history")
      .select("track_key, title, artist, art_url, url, saved, interesting, acted_at")
      .eq("user_id", user.id)
      .or("saved.eq.true,interesting.eq.true")
      .order("acted_at", { ascending: false })
      .limit(200);
    return (
      <div className="space-y-8 animate-fade-up">
        {header}
        <CommunityTabs />
        {tabs}
        {kept?.length ? (
          <ol className="sheet divide-y-[1.5px] divide-dashed divide-rule p-4 sm:p-5">
            {kept.map((k) => (
              <li key={k.track_key} className="py-3 first:pt-0 last:pb-0">
                <SongRow song={{ track_id: null, title: k.title, artist: k.artist, art_url: k.art_url, url: k.url }}>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {k.saved && <span className="text-riso-red">★ Saved</span>}
                    {k.interesting && <span className="text-riso-blue">✦ Interesting</span>}
                    {k.saved && <UnkeepButton trackKey={k.track_key} mark="saved" label="Unsave" />}
                    {k.interesting && <UnkeepButton trackKey={k.track_key} mark="interesting" label="Unmark" />}
                  </p>
                </SongRow>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="Nothing kept yet" body="Save songs or mark them interesting while you dig, and they'll wait for you here." href="/community/bins" cta="Start digging" scribble="crate: empty" />
        )}
      </div>
    );
  }

  const f = parseFilters(sp);
  let failed = false;
  try {
    await ensureBinsFresh();
  } catch (e) {
    console.error("dusty bins rebuild failed", e);
    failed = true;
  }
  const [{ tracks, facets, total }, status] = await Promise.all([loadBin(user.id, f), binStatus()]);
  const filtered = Object.values(f).some((v) => v !== null);
  const anyRare = [...facets.categories.values()].some((n) => n > 0);

  return (
    <div className="space-y-8">
      {header}
      <CommunityTabs />
      {tabs}

      <section aria-label="Filters" className="space-y-3">
        <nav aria-label="Bins" className="scroll-thin -mx-1 flex gap-1 overflow-x-auto border-b-[1.5px] border-ink px-1 pt-2">
          <Divider href={hrefWith(f, { category: null })} active={!f.category}>
            Every bin
          </Divider>
          {BIN_CATEGORIES.filter((c) => f.category === c.id || (facets.categories.get(c.id) ?? 0) > 0).map((c) => (
            <Divider key={c.id} href={hrefWith(f, { category: c.id })} active={f.category === c.id}>
              <span aria-hidden>{c.emoji}</span> {c.label} <span className="opacity-60">{facets.categories.get(c.id) ?? 0}</span>
            </Divider>
          ))}
        </nav>
        <details className="sheet group p-4" open={filtered && !f.category ? true : undefined}>
          <summary className="cursor-pointer list-none font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
            <span className="group-open:hidden">＋</span>
            <span className="hidden group-open:inline">－</span> Narrow it down
          </summary>
          <div className="mt-4 space-y-4">
            {(
              [
                ["Genre", "genre", facets.genres],
                ["Decade", "decade", facets.decades],
                ["Language (best guess)", "language", facets.languages],
              ] as const
            ).map(([label, key, values]) =>
              values.length ? (
                <div key={key}>
                  <p className="label">{label}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Chip href={hrefWith(f, { [key]: null })} active={!f[key]}>
                      Any
                    </Chip>
                    {values.slice(0, 14).map(([v, n]) => (
                      <Chip key={v} href={hrefWith(f, { [key]: v })} active={f[key] === v}>
                        {capitalise(v)} <span className="text-ink-faint">{n}</span>
                      </Chip>
                    ))}
                  </div>
                </div>
              ) : null,
            )}
            <div>
              <p className="label">How rare</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Chip href={hrefWith(f, { rarity: null })} active={!f.rarity}>
                  Any
                </Chip>
                <Chip href={hrefWith(f, { rarity: 1 })} active={f.rarity === 1}>
                  Only one listener
                </Chip>
                <Chip href={hrefWith(f, { rarity: 2 })} active={f.rarity === 2}>
                  Two listeners
                </Chip>
              </div>
            </div>
            <form action="/community/bins" className="flex flex-wrap items-end gap-2">
              {(Object.keys(PARAM) as (keyof BinFilters)[])
                .filter((k) => k !== "artist" && f[k] !== null)
                .map((k) => (
                  <input key={k} type="hidden" name={PARAM[k]} value={String(f[k])} />
                ))}
              <label className="min-w-0 flex-1">
                <span className="label">Artist</span>
                <input name="artist" defaultValue={f.artist ?? ""} maxLength={60} placeholder="Any artist" className="input mt-1.5" />
              </label>
              <button className="btn-ink btn-sm">Search</button>
              {filtered && (
                <Link href="/community/bins" className="btn-ghost btn-sm">
                  Clear all
                </Link>
              )}
            </form>
          </div>
        </details>
      </section>

      {failed && <p className="note-err">The bins couldn&apos;t be restocked just now, so you&apos;re seeing the last batch.</p>}

      {tracks.length ? (
        <>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            {tracks.length} of {total} {f.category ? binCategory(f.category).label.toLowerCase() : "rare songs"} · from {status.pool_users} listeners&apos; crates
          </p>
          <ul className="grid gap-5 sm:grid-cols-2">
            {tracks.map((t, i) => (
              <li key={t.track_key}>
                <BinCard track={t} delay={Math.min(i, 8) * 40} />
              </li>
            ))}
          </ul>
          <p className="text-center font-serif italic text-ink-muted">
            Dug through these? Skip the ones that aren&apos;t for you and <Link href={hrefWith(f, {})} className="underline decoration-dotted underline-offset-4 hover:text-riso-red">reload</Link> for more.
          </p>
        </>
      ) : status.pool_users < MIN_POOL_USERS ? (
        <EmptyState
          title="The bins are still filling up"
          body={`Rarity only means something once a few people share their playlists. Right now ${status.pool_users} ${status.pool_users === 1 ? "listener does" : "listeners do"}. Invite a friend or two.`}
          href="/playlists"
          cta="Add your playlists"
          scribble="bins: filling"
        />
      ) : filtered ? (
        <EmptyState title="Nothing in this corner" body="No rare songs match those filters. Try a wider decade, another genre or any artist." href="/community/bins" cta="Clear the filters" scribble="no dust here" />
      ) : anyRare ? (
        <EmptyState title="You've dug through everything" body="You've kept or skipped every rare song for now. Come back after people add new playlists." href="/community/bins?view=kept" cta="See what you kept" scribble="bins: emptied" />
      ) : (
        <EmptyState title="Nothing rare yet" body="Every song here is in lots of crates. As more people share playlists, the deep cuts will turn up." href="/playlists" cta="Add your playlists" scribble="no dust yet" />
      )}
    </div>
  );
}
