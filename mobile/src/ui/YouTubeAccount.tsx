/**
 * The Crate's YouTube Music card: connect the account, then pick many playlists at once
 * (GET /api/v1/music/youtube/playlists, POST .../import in small batches, DELETE to disconnect).
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { AccountPlaylists, AccountStatus, ImportOutcome } from "@tunemate/core/api/v1";
import { MAX_PLAYLISTS } from "@tunemate/core/api/rules";
import { describeBatch, importInBatches, type BatchResult } from "@tunemate/core/music/batch-import";
import { api, ApiError, get } from "@/api/client";
import { connectYouTube } from "@/lib/youtube";
import { Button } from "./Button";
import { confirm } from "./confirm";
import { Glass } from "./Glass";
import { errorMessage, Loading } from "./States";
import { Text } from "./Text";
import { useTheme } from "./theme";

// Everything that follows the crate: taste, matches, the community hub, the profile.
const CRATE_DEPENDENTS = [["playlists"], ["taste"], ["people"], ["community"], ["me"]];

type Note = { tone: "ok" | "err"; text: string } | null;

export function YouTubeAccount({ account }: { account: AccountStatus }) {
  const t = useTheme();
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
    if (!(await confirm("Disconnect YouTube Music?", "Playlists you picked from that account will be removed from your crate. Public playlists you added by link stay.", "Disconnect"))) return;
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
    <Glass tier="raised" style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.dot, { backgroundColor: expired ? t.c.yellow : account.connected ? t.c.green : "transparent", borderColor: t.c.ink }]} />
        <View style={styles.flex}>
          <Text variant="headline" size={18}>
            YouTube Music
          </Text>
          <Text variant="label" size={13} tone="soft">
            {status}
          </Text>
        </View>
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
        <Text variant="small" tone={note.tone === "ok" ? "soft" : "red"} accessibilityLiveRegion="polite">
          {note.text}
        </Text>
      )}
    </Glass>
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
        <Text variant="small" tone="red">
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
        <Text variant="label" size={13}>
          {limit ? `Room for ${limit} more` : `Crate full (${MAX_PLAYLISTS})`}
        </Text>
        <Text variant="mono" size={11} tone="muted">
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
            accessibilityLabel={`${p.title}${p.trackCount != null ? `, ${p.trackCount} track${p.trackCount === 1 ? "" : "s"}` : ""}${p.imported ? ", already in your crate" : ""}`}
            accessibilityState={{ checked: on, disabled: off }}
            disabled={off}
            onPress={() => toggle(p.id)}
            style={[styles.row, { borderRadius: t.radii.field, backgroundColor: chosen.has(p.id) ? "rgba(242,92,70,0.18)" : "transparent", opacity: p.imported ? 0.55 : 1 }]}
          >
            <View style={[styles.box, { borderColor: t.c.ink, backgroundColor: on ? t.c.ink : "transparent" }]}>
              {on && (
                <Text size={12} weight={700} tone="paper">
                  ✓
                </Text>
              )}
            </View>
            {p.coverUrl ? (
              <Image source={{ uri: p.coverUrl }} style={[styles.cover, { borderRadius: t.radii.art }]} contentFit="cover" />
            ) : (
              <View style={[styles.cover, { borderRadius: t.radii.art, backgroundColor: t.c.vinyl }]} />
            )}
            <View style={styles.flex}>
              <Text weight={600} numberOfLines={1}>
                {p.title}
              </Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {p.imported ? "Already in your crate" : [p.trackCount != null ? `${p.trackCount} track${p.trackCount === 1 ? "" : "s"}` : null, p.note].filter(Boolean).join(" · ")}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {error && (
        <Text variant="small" tone="red" accessibilityLiveRegion="polite">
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
          Pulling in tracks. Keep the app open; big crates take a minute or two.
        </Text>
      )}
      <Button kind="ghost" label="Cancel" disabled={busy} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  flex: { flex: 1, gap: 2 },
  pick: { gap: 8 },
  pickHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  box: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  cover: { width: 40, height: 40 },
});
