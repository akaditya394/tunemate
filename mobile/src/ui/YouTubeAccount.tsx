/**
 * The YouTube Music panel on Playlists: connect the account, then pick many playlists at once
 * (GET /api/v1/music/youtube/playlists, POST .../import in small batches, DELETE to disconnect).
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { AccountPlaylists, AccountStatus, ImportOutcome } from "@tunemate/core/api/v1";
import { MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import { describeBatch, importInBatches, type BatchResult } from "@tunemate/core/music/batch-import";
import { api, ApiError, get } from "@/api/client";
import { connectYouTube } from "@/lib/youtube";
import { Button, Icon } from "./Button";
import { confirm } from "./confirm";
import { Cover } from "./Cover";
import { Head, Panel } from "./Row";
import { errorMessage, Loading, Note as Message } from "./States";
import { Text } from "./Text";
import { radius, useTheme } from "./theme";

// Everything that follows your playlists: taste, matches, the community hub, the profile.
const CRATE_DEPENDENTS = [["playlists"], ["taste"], ["people"], ["community"], ["me"]];

type Note = { tone: "ok" | "err"; text: string } | null;

export function YouTubeAccount({ account }: { account: AccountStatus }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<"connect" | "disconnect" | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [picking, setPicking] = useState(false);
  const expired = account.status === "expired";
  const refreshCrate = () => Promise.all(CRATE_DEPENDENTS.map((queryKey) => qc.invalidateQueries({ queryKey })));

  async function connect() {
    setNote(null);
    setBusy("connect");
    const r = await connectYouTube();
    setBusy(null);
    if (r === "cancelled") return;
    if (r !== "connected") return setNote({ tone: "err", text: r });
    await refreshCrate();
    setNote({ tone: "ok", text: "Connected. Now pick the playlists that sound like you." });
    setPicking(true);
  }

  async function disconnect() {
    if (!(await confirm("Disconnect YouTube Music?", "Playlists you picked from that account will be removed. Public playlists you added by link stay.", "Disconnect"))) return;
    setNote(null);
    setBusy("disconnect");
    try {
      await api("DELETE", "/music/youtube");
      setPicking(false);
      await refreshCrate();
      setNote({ tone: "ok", text: "Disconnected. Playlists from that account were removed." });
    } catch (e) {
      setNote({ tone: "err", text: errorMessage(e) });
    }
    setBusy(null);
  }

  const status = expired ? "Connection expired" : account.connected ? (account.accountLabel ? `Connected as ${account.accountLabel}` : "Connected") : "Not connected";

  return (
    <Panel>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Head title="YouTube Music" size={20} />
        </View>
        <Text variant="small" weight={600} tone={expired ? "danger" : "soft"} numberOfLines={1} style={styles.status}>
          {status}
        </Text>
      </View>
      <Text variant="small" tone="soft">
        {account.connected && !expired
          ? "Pick from your own playlists, private ones included. No need to paste links one by one."
          : "Connect once and pick from all your playlists, private ones included. TuneMate can only read them, never change them."}
      </Text>

      {(!account.connected || expired) && <Button label={expired ? "Reconnect" : "Connect YouTube Music"} loading={busy === "connect"} loadingLabel="Opening Google…" disabled={!!busy} onPress={connect} />}
      {account.connected && !expired && !picking && <Button label="Choose playlists" disabled={!!busy} onPress={() => (setNote(null), setPicking(true))} />}
      {picking && account.connected && !expired && (
        <Picker
          onClose={() => setPicking(false)}
          onDone={async (n) => {
            setPicking(false);
            setNote(n);
            await refreshCrate();
          }}
          onReconnect={async (text) => {
            setPicking(false);
            setNote({ tone: "err", text });
            await refreshCrate();
          }}
        />
      )}
      {account.connected && <Button kind="ghost" label="Disconnect" loading={busy === "disconnect"} disabled={!!busy} onPress={disconnect} />}
      {note && (
        <Message ok={note.tone === "ok"}>{note.text}</Message>
      )}
    </Panel>
  );
}

function Picker({ onClose, onDone, onReconnect }: { onClose: () => void; onDone: (n: Note) => void; onReconnect: (text: string) => void }) {
  const t = useTheme();
  const q = useQuery({ queryKey: ["youtube-playlists"], queryFn: () => get<AccountPlaylists>("/music/youtube/playlists"), staleTime: 0, gcTime: 0, retry: false });
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (q.isPending) return <Loading label="Fetching your playlists…" />;
  if (q.isError) {
    const reconnect = q.error instanceof ApiError && q.error.code === "reconnect";
    return (
      <View style={styles.pick}>
        <Text variant="small" size={15} tone="danger">
          {errorMessage(q.error)}
        </Text>
        <Button kind="ghost" label={reconnect ? "OK" : "Try again"} onPress={() => (reconnect ? onReconnect(errorMessage(q.error)) : q.refetch())} />
      </View>
    );
  }

  const { playlists, room } = q.data;
  const fresh = playlists.filter((p) => !p.imported);
  const limit = Math.max(0, room);
  const busy = progress !== null;
  const allChosen = chosen.size > 0 && chosen.size === Math.min(fresh.length, limit);

  if (!playlists.length) {
    return (
      <View style={styles.pick}>
        <Text variant="small" tone="soft">
          No playlists in this YouTube account yet. Make one on YouTube Music, then come back.
        </Text>
        <Button kind="ghost" label="Close" onPress={onClose} />
      </View>
    );
  }

  const toggle = (id: string) =>
    setChosen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else if (n.size < limit) n.add(id);
      return n;
    });

  async function importChosen() {
    if (busy || !chosen.size) return;
    setError(null);
    const ids = [...chosen];
    const batch = async (b: string[]): Promise<BatchResult> => {
      try {
        const r = await api<{ data: ImportOutcome[] }>("POST", "/music/youtube/import", { ids: b });
        return { ok: true, data: r.data };
      } catch (e) {
        return { ok: false, error: errorMessage(e), reconnect: e instanceof ApiError && e.code === "reconnect" };
      }
    };
    const summary = await importInBatches(ids, batch, (done, total) => setProgress({ done, total }));
    setProgress(null);
    const msg = describeBatch(summary, ids.length);
    if (summary.reconnect) return onReconnect(msg.text);
    // Nothing landed: stay open so they can try again with the same picks.
    if (!summary.imported) return setError(msg.text);
    onDone(msg);
  }

  return (
    <View style={styles.pick}>
      <View style={styles.pickHead}>
        <Text variant="title" size={15}>
          {limit ? `Room for ${limit} more` : `No room left (${MAX_PLAYLISTS} playlists)`}
        </Text>
        <Text variant="small" tone="muted">
          {chosen.size} chosen · {fresh.length} new
        </Text>
      </View>
      {fresh.length > 1 && limit > 0 && (
        <Button
          kind="ghost"
          label={allChosen ? "Clear selection" : fresh.length > limit ? `Select first ${limit}` : `Select all ${fresh.length} new`}
          disabled={busy}
          onPress={() => setChosen(allChosen ? new Set() : new Set(fresh.slice(0, limit).map((p) => p.id)))}
        />
      )}
      {playlists.map((p) => {
        const on = p.imported || chosen.has(p.id);
        const off = p.imported || busy || (!chosen.has(p.id) && chosen.size >= limit);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="checkbox"
            accessibilityLabel={`${p.title}${p.trackCount != null ? `, ${p.trackCount} song${p.trackCount === 1 ? "" : "s"}` : ""}${p.imported ? ", already added" : ""}`}
            accessibilityState={{ checked: on, disabled: off }}
            disabled={off}
            onPress={() => toggle(p.id)}
            style={[styles.row, { backgroundColor: chosen.has(p.id) ? t.c.wash : "transparent", opacity: p.imported ? 0.55 : 1 }]}
          >
            <View style={[styles.box, { borderColor: on ? t.c.ink : t.c.muted, backgroundColor: on ? t.c.ink : "transparent" }]}>
              {on && <Icon name="check" size={16} color={t.c.paper} />}
            </View>
            <Cover url={p.coverUrl} seed={p.id} label={p.title} size={46} />
            <View style={styles.flex}>
              <Text variant="title" numberOfLines={1}>
                {p.title}
              </Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {p.imported ? "Already added" : [p.trackCount != null ? `${p.trackCount} song${p.trackCount === 1 ? "" : "s"}` : null, p.note].filter(Boolean).join(" · ")}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {error && (
        <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button
        label={`Import ${chosen.size || ""}`.trim()}
        loading={busy}
        loadingLabel={progress ? `${progress.done} of ${progress.total} done…` : "Importing…"}
        disabled={!chosen.size}
        onPress={importChosen}
      />
      {busy && (
        <Text variant="small" tone="soft" accessibilityLiveRegion="polite">
          Reading the songs. Keep the app open; a big import takes a minute or two.
        </Text>
      )}
      <Button kind="ghost" label="Cancel" disabled={busy} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1, gap: 2 },
  pick: { gap: 8 },
  pickHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 7, marginHorizontal: -7, borderRadius: radius.art },
  status: { maxWidth: "50%" },
  box: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
