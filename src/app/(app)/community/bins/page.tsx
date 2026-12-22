import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { getBinDig, getBinKept } from "@/server/services/bin-reads";
import { BIN_FILTER_PARAMS as PARAM, type BinFilters } from "@tunemate/core/api/community";
import { BIN_CATEGORIES, MIN_POOL_USERS, binCategory, capitalise } from "@tunemate/core/bins/classify";
import { DiscoverHeader } from "@/app/(app)/community/DiscoverHeader";
import { EmptyState } from "@/components/EmptyState";
import { SongRow } from "@/components/community/SongCard";
import { CommunityTabs } from "../CommunityTabs";
import { BinCard, UnkeepButton } from "./BinCard";

export const metadata = { title: "Dusty Bins" };

type SP = Record<string, string | string[] | undefined>;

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

/** One bin, with how many songs are in it. */
function Divider({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`chip shrink-0 gap-1.5 ${active ? "chip-on" : ""}`}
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
      className={`chip shrink-0 gap-1 ${active ? "chip-on" : ""}`}
    >
      {children}
    </Link>
  );
}

export default async function DustyBinsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await requireUser();
  const view = sp.view === "kept" ? "kept" : "dig";

  const header = (
    <DiscoverHeader page="bins"
      lines={["Dusty","bins"]}
      standfirst="Songs that only one or two people on TuneMate have. Deep cuts, odd ones and artists nobody else has found yet. Owners stay anonymous."
    />
  );
  const tabs = (
    <div className="flex items-center gap-6" role="tablist" aria-label="View">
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
          className={`min-h-[44px] content-center border-b-2 text-[17px] font-bold ${view === id ? "border-[rgb(var(--ink))]" : "border-transparent text-ink-muted hover:text-ink"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );

  if (view === "kept") {
    const { songs: kept } = await getBinKept(ctx);
    return (
      <div className="space-y-8 animate-fade-up">
        {header}
        <CommunityTabs />
        {tabs}
        {kept.length ? (
          <ol className="sheet divide-y divide-ink p-4 sm:p-5">
            {kept.map((k) => (
              <li key={k.track_key} className="py-3 first:pt-0 last:pb-0">
                <SongRow song={{ title: k.title, artist: k.artist, art_url: k.art_url, url: k.url }}>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-ink-muted">
                    {k.saved && <span className="text-accent">Saved</span>}
                    {k.interesting && <span className="text-ink">Interesting</span>}
                    {k.saved && <UnkeepButton trackKey={k.track_key} mark="saved" label="Unsave" />}
                    {k.interesting && <UnkeepButton trackKey={k.track_key} mark="interesting" label="Unmark" />}
                  </p>
                </SongRow>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="Nothing kept yet" body="Save songs or mark them interesting while you dig, and they'll wait for you here." href="/community/bins" cta="Start digging" />
        )}
      </div>
    );
  }

  const { filters: f, tracks, facets, total, poolUsers, stale: failed } = await getBinDig(ctx, sp);
  const status = { pool_users: poolUsers };
  const filtered = Object.values(f).some((v) => v !== null);
  const anyRare = Object.values(facets.categories).some((n) => (n ?? 0) > 0);

  return (
    <div className="space-y-8">
      {header}
      <CommunityTabs />
      {tabs}

      <section aria-label="Filters" className="space-y-3">
        <nav aria-label="Bins" className="no-scrollbar flex gap-2 overflow-x-auto md:flex-wrap">
          <Divider href={hrefWith(f, { category: null })} active={!f.category}>
            Every bin
          </Divider>
          {BIN_CATEGORIES.filter((c) => f.category === c.id || (facets.categories[c.id] ?? 0) > 0).map((c) => (
            <Divider key={c.id} href={hrefWith(f, { category: c.id })} active={f.category === c.id}>
              {c.label} <span className="opacity-60">{facets.categories[c.id] ?? 0}</span>
            </Divider>
          ))}
        </nav>
        <details className="sheet group px-4 py-1" open={filtered && !f.category ? true : undefined}>
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-[17px] font-bold">
            <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
            Narrow it down
          </summary>
          <div className="mt-2 space-y-4 pb-4">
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

      {failed && <p className="note-err">The bins couldn&apos;t be refreshed just now, so you&apos;re seeing the last batch.</p>}

      {tracks.length ? (
        <>
          <p className="text-[15px] text-ink-muted">
            {tracks.length} of {total} {f.category ? binCategory(f.category).label.toLowerCase() : "rare songs"}, from {status.pool_users} people&apos;s playlists
          </p>
          <ul data-queue className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {tracks.map((t, i) => (
              <li key={t.track_key}>
                <BinCard track={t} delay={Math.min(i, 8) * 40} />
              </li>
            ))}
          </ul>
          <p className="text-[17px] text-ink-muted">
            Dug through these? Skip the ones that aren&apos;t for you and <Link href={hrefWith(f, {})} className="underline underline-offset-4 hover:text-accent">reload</Link> for more.
          </p>
        </>
      ) : status.pool_users < MIN_POOL_USERS ? (
        <EmptyState
          title="Still filling"
          body={`Rarity only means something once a few people share their playlists. Right now ${status.pool_users} ${status.pool_users === 1 ? "listener does" : "listeners do"}. Invite a friend or two.`}
          href="/playlists"
          cta="Add your playlists"
        />
      ) : filtered ? (
        <EmptyState title="No match here" body="No rare songs match those filters. Try a wider decade, another genre or any artist." href="/community/bins" cta="Clear the filters" />
      ) : anyRare ? (
        <EmptyState title="All dug up" body="You've kept or skipped every rare song for now. Come back after people add new playlists." href="/community/bins?view=kept" cta="See what you kept" />
      ) : (
        <EmptyState title="Nothing rare yet" body="Every song here is on lots of playlists. As more people share playlists, the deep cuts will turn up." href="/playlists" cta="Add your playlists" />
      )}
    </div>
  );
}
