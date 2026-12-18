"use client";

import { useHydrated } from "@/lib/use-hydrated";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AccountStatus } from "@/lib/music/accounts";
import {
  disconnectMusicAccount,
  importFromAccount,
  listAccountPlaylists,
  refreshPlatform,
  type PickablePlaylist,
} from "@/app/actions/music";
import { MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import { describeBatch, importInBatches } from "@tunemate/core/music/batch-import";

const META = {
  youtube: {
    name: "YouTube Music",
    stripe: "bg-riso-red",
    blurb: "Pick from your own playlists, private ones included, or paste any public link below.",
  },
} as const;


function ago(iso: string | null) {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 48) return `${h} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Relative times depend on the visitor's clock, so they appear once the page is live in the browser. */
function SyncedAgo({ iso }: { iso: string | null }) {
  const hydrated = useHydrated();
  return <span>{hydrated ? ago(iso) : ""}</span>;
}

export function MusicAccounts({ accounts, counts }: { accounts: AccountStatus[]; counts: Record<string, number> }) {
  return (
    <section aria-labelledby="sources-heading" className="space-y-3">
      <h2 id="sources-heading" className="kicker">
        Where your music lives
      </h2>
      <div className="grid gap-4">
        {accounts.map((a) => (
          <PlatformCard key={a.platform} account={a} count={counts[a.platform] ?? 0} room={MAX_PLAYLISTS - Object.values(counts).reduce((n, c) => n + c, 0)} />
        ))}
      </div>
    </section>
  );
}

function PlatformCard({ account, count, room }: { account: AccountStatus; count: number; room: number }) {
  const meta = META[account.platform];
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [picker, setPicker] = useState<PickablePlaylist[] | null>(null);
  const expired = account.status === "expired";

  const act = (fn: () => Promise<void>) =>
    start(async () => {
      setNote(null);
      try {
        await fn();
      } catch {
        setNote({ tone: "err", text: "Something went wrong. Try again." });
      }
    });

  const connect = () => {
    window.location.href = "/api/music/youtube/connect";
  };

  const openPicker = () =>
    act(async () => {
      const r = await listAccountPlaylists(account.platform);
      if (!r.ok) {
        setNote({ tone: "err", text: r.error });
        if (r.reconnect) router.refresh();
        return;
      }
      setPicker(r.data ?? []);
    });

  const refresh = () =>
    act(async () => {
      // A big crate refreshes over several calls, oldest playlists first; each call stops before the time limit.
      const since = new Date().toISOString();
      let refreshed = 0;
      let failed = 0;
      for (;;) {
        const r = await refreshPlatform(account.platform, since);
        if (!r.ok) {
          setNote({ tone: "err", text: refreshed ? `Refreshed ${refreshed}, then stopped: ${r.error}` : r.error });
          break;
        }
        refreshed += r.data?.refreshed ?? 0;
        // Failed playlists stay oldest, so every round retries them: the latest round's count is the true one.
        failed = r.data?.failed ?? 0;
        const remaining = r.data?.remaining ?? 0;
        // Stop when done, or when a round got nowhere (everything left failed).
        if (!remaining || !r.data?.refreshed) {
          setNote({
            tone: failed ? "err" : "ok",
            text: refreshed
              ? `Refreshed ${refreshed} playlist${refreshed === 1 ? "" : "s"}${failed ? `, ${failed} couldn't be reached` : ""}.`
              : (r.message ?? "Nothing to refresh yet."),
          });
          break;
        }
        setNote({ tone: "ok", text: `Refreshed ${refreshed} so far, ${remaining} to go. Keep this page open…` });
      }
      router.refresh();
    });

  const disconnect = () => {
    if (!confirm(`Disconnect ${meta.name}? Playlists you imported stay in your crate.`)) return;
    act(async () => {
      const r = await disconnectMusicAccount(account.platform);
      setNote(r.ok ? { tone: "ok", text: r.message ?? "Disconnected." } : { tone: "err", text: r.error });
      setPicker(null);
      router.refresh();
    });
  };

  const status = !account.available
    ? { dot: "bg-paper-dark", text: "Not switched on yet" }
    : expired
      ? { dot: "bg-riso-yellow", text: "Connection expired" }
      : account.connected
        ? { dot: "bg-riso-green", text: account.accountLabel ? `Connected as ${account.accountLabel}` : "Connected" }
        : { dot: "bg-paper", text: "Not connected" };

  return (
    <article className="relative min-w-0 border-[1.5px] border-ink bg-paper-light">
      <div className={`h-2 ${meta.stripe}`} aria-hidden />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-2xl uppercase leading-none tracking-wide">{meta.name}</h3>
            <p className="mt-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-ink ${status.dot}`} />
              <span className="truncate">{status.text}</span>
            </p>
          </div>
          <p className="shrink-0 text-right font-mono text-[11px] text-ink-muted">
            {count} in crate
            {account.connected && (
              <>
                <br />
                synced <SyncedAgo iso={account.lastSyncedAt} />
              </>
            )}
          </p>
        </div>

        <p className="text-[14px] text-ink-soft">{account.available ? meta.blurb : account.unavailableReason}</p>

        <div className="flex flex-wrap gap-2">
          {account.available && !account.connected && (
            <button type="button" onClick={connect} disabled={pending} className="btn-primary btn-sm">
              Connect {meta.name}
            </button>
          )}
          {account.available && expired && (
            <button type="button" onClick={connect} disabled={pending} className="btn-primary btn-sm">
              Reconnect
            </button>
          )}
          {account.available && account.connected && !expired && (
            <button type="button" onClick={openPicker} disabled={pending} className="btn-ink btn-sm">
              {count ? "Import more" : "Choose playlists"}
            </button>
          )}
          {count > 0 && (
            <button type="button" onClick={refresh} disabled={pending} className="btn-ghost btn-sm">
              ↻ Refresh all
            </button>
          )}
          {account.connected && (
            <button type="button" onClick={disconnect} disabled={pending} className="btn-ghost btn-sm">
              Disconnect
            </button>
          )}
        </div>

        {pending && <p className="font-hand text-lg text-riso-blue">working on it…</p>}
        {note && <p className={note.tone === "ok" ? "note-ok" : "note-err"}>{note.text}</p>}
        {picker && (
          <Picker
            platform={account.platform}
            items={picker}
            room={room}
            onClose={() => setPicker(null)}
            onDone={(msg) => {
              setPicker(null);
              setNote(msg);
              router.refresh();
            }}
          />
        )}
      </div>
    </article>
  );
}

function Picker({
  platform,
  items,
  room,
  onClose,
  onDone,
}: {
  platform: "youtube";
  items: PickablePlaylist[];
  /** How many more playlists fit in the crate. */
  room: number;
  onClose: () => void;
  onDone: (msg: { tone: "ok" | "err"; text: string }) => void;
}) {
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fresh = items.filter((i) => !i.imported);
  const limit = Math.max(0, room);

  const toggle = (id: string) =>
    setChosen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else if (n.size < limit) n.add(id);
      return n;
    });
  const allChosen = chosen.size > 0 && chosen.size === Math.min(fresh.length, limit);
  const selectAll = () => setChosen(allChosen ? new Set() : new Set(fresh.slice(0, limit).map((p) => p.id)));

  async function submit() {
    if (busy || !chosen.size) return;
    setBusy(true);
    setError(null);
    const ids = [...chosen];
    const summary = await importInBatches(ids, (batch) => importFromAccount(platform, batch), (done, total) => setProgress({ done, total }));
    setBusy(false);
    setProgress(null);
    const msg = describeBatch(summary, ids.length);
    // Nothing landed: stay open so they can try again with the same picks.
    if (!summary.imported) return setError(msg.text);
    onDone(msg);
  }

  if (!items.length) {
    return (
      <div className="note-info flex items-center justify-between gap-3">
        <span>No playlists found in this account yet.</span>
        <button type="button" onClick={onClose} className="btn-ghost btn-sm">
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="border-t-[1.5px] border-dashed border-ink pt-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-3">
        <p className="label">{limit ? `Room for ${limit} more in your crate` : `Your crate is full (${MAX_PLAYLISTS} playlists)`}</p>
        <p className="font-mono text-[11px] text-ink-muted">
          {chosen.size} chosen · {fresh.length} new
        </p>
      </div>
      {fresh.length > 1 && limit > 0 && (
        <button type="button" onClick={selectAll} disabled={busy} className="btn-ghost btn-sm mb-2">
          {allChosen ? "Clear selection" : fresh.length > limit ? `Select first ${limit}` : `Select all ${fresh.length} new`}
        </button>
      )}
      <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
        {items.map((p) => (
          <li key={p.id}>
            <label
              className={`flex items-center gap-3 border-[1.5px] px-2 py-1.5 ${p.imported ? "border-transparent opacity-60" : "cursor-pointer border-transparent hover:border-ink"} ${chosen.has(p.id) ? "!border-ink bg-riso-yellow/40" : ""}`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-ink"
                disabled={p.imported || busy || (!chosen.has(p.id) && chosen.size >= limit)}
                checked={p.imported || chosen.has(p.id)}
                onChange={() => toggle(p.id)}
              />
              {p.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.coverUrl} alt="" className="h-9 w-9 shrink-0 border border-ink object-cover" />
              ) : (
                <span aria-hidden className="h-9 w-9 shrink-0 border border-ink bg-paper-dark" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{p.title}</span>
                <span className="block truncate font-mono text-[11px] text-ink-muted">
                  {p.imported ? "already in your crate" : [p.trackCount != null ? `${p.trackCount} track${p.trackCount === 1 ? "" : "s"}` : null, p.note].filter(Boolean).join(" · ")}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="note-err mt-2">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={submit} disabled={!chosen.size || busy} className="btn-primary btn-sm">
          {busy ? "Importing…" : `Import ${chosen.size || ""}`.trim()}
        </button>
        <button type="button" onClick={onClose} disabled={busy} className="btn-ghost btn-sm">
          Cancel
        </button>
        {progress && (
          <span className="font-hand text-lg text-riso-blue" aria-live="polite">
            {progress.done} of {progress.total} done, keep this page open…
          </span>
        )}
      </div>
    </div>
  );
}
