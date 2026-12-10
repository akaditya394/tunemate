/** Delete the account from the app (DELETE /api/v1/me), after typing DELETE in a sheet. */
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { api, ApiError } from "@/api/client";
import { supabase } from "@/lib/supabase";
import { unregisterPush } from "@/lib/push";
import { Button } from "./Button";
import { Field } from "./Field";
import { Sheet } from "./Sheet";
import { Text } from "./Text";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = typed.trim().toUpperCase() === "DELETE";

  const close = () => {
    if (busy) return;
    setOpen(false);
    setTyped("");
    setError(null);
  };

  async function remove() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      // Stop this phone's notifications while still signed in; the account's other tokens go with it.
      await unregisterPush();
      await api("DELETE", "/me", { confirm: typed.trim() });
      // Signing out sends the app to the sign-in screen and clears every cached screen.
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {
      setBusy(false);
      setError(e instanceof ApiError ? e.message : "Couldn't reach TuneMate. Check your connection and try again.");
    }
  }

  return (
    <>
      <Button kind="ghost" label="Delete account…" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={close}>
        <Text variant="headline" size={30} accessibilityRole="header">
          Delete your account?
        </Text>
        <Text variant="body" tone="muted">
          This removes your profile, playlists, taste profile, matches, chats, mixtapes and posts for good. People you talked with lose your
          conversations too. It can&apos;t be undone.
        </Text>
        <Field
          label="Type DELETE to confirm"
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!busy}
          onSubmitEditing={remove}
          returnKeyType="done"
        />
        {error && (
          <Text variant="small" tone="red" accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}
        <View style={styles.row}>
          <Button label="Delete everything" loading={busy} loadingLabel="Deleting…" disabled={!ready} onPress={remove} style={styles.flex} />
          <Button kind="ghost" label="Cancel" disabled={busy} onPress={close} />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
});
