/** Edit the profile in the app (PATCH /api/v1/me), and the Discoverable switch. The photo is changed on the website. */
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import type { Me, ProfileInput } from "@tunemate/core/api/v1";
import { ApiError } from "@/api/client";
import { useUpdateProfile } from "@/api/mutations";
import { Button } from "./Button";
import { Field } from "./Field";
import { Text } from "./Text";
import { useTheme } from "./theme";

const cardOf = (me: Me): ProfileInput => ({
  display_name: me.display_name,
  bio: me.bio,
  city: me.city,
  age: me.age,
  avatar_url: me.avatar_url,
  discoverable: me.discoverable,
});

const message = (e: unknown) => (e instanceof ApiError ? e.message : "Couldn't save. Check your connection and try again.");

export function ProfileEditor({ me, onDone }: { me: Me; onDone: () => void }) {
  const save = useUpdateProfile();
  const [name, setName] = useState(me.display_name);
  const [bio, setBio] = useState(me.bio ?? "");
  const [city, setCity] = useState(me.city ?? "");
  const [age, setAge] = useState(me.age ? String(me.age) : "");

  const submit = () => {
    if (save.isPending) return;
    save.mutate(
      { ...cardOf(me), display_name: name.trim(), bio: bio.trim() || null, city: city.trim() || null, age: age.trim() ? Number(age.trim()) : null },
      { onSuccess: onDone },
    );
  };

  return (
    <View style={styles.form}>
      <Field label="Display name" value={name} onChangeText={setName} maxLength={50} autoComplete="name" />
      <Field label="Bio" value={bio} onChangeText={setBio} maxLength={280} multiline placeholder="What do you have on repeat?" style={styles.bio} hint={`${bio.length}/280`} />
      <Field label="City" value={city} onChangeText={setCity} maxLength={60} hint="Shown on your profile. Leave empty to hide it." />
      <Field label="Age" value={age} onChangeText={(v) => setAge(v.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={3} hint="Optional, 18 or over." />
      {save.isError && (
        <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
          {message(save.error)}
        </Text>
      )}
      <View style={styles.row}>
        <Button label="Save" loading={save.isPending} loadingLabel="Saving…" disabled={!name.trim()} onPress={submit} style={styles.flex} />
        <Button kind="ghost" label="Cancel" disabled={save.isPending} onPress={onDone} />
      </View>
      <Text variant="small" tone="muted">
        To change your photo, use Profile &amp; privacy on the website.
      </Text>
    </View>
  );
}

/** Saves straight away; on failure the switch goes back and says why. */
export function DiscoverableSwitch({ me }: { me: Me }) {
  const t = useTheme();
  const save = useUpdateProfile();
  const value = save.isPending ? !me.discoverable : me.discoverable;
  return (
    <View style={styles.switchRow}>
      <View style={styles.flex}>
        <Text variant="title" size={17}>
          Discoverable
        </Text>
        <Text variant="small" tone="muted">
          {value ? "You appear in other people's matches." : "Hidden from matches. People you're connected with can still see you."}
        </Text>
        {save.isError && (
          <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
            {message(save.error)}
          </Text>
        )}
      </View>
      <Switch
        accessibilityLabel="Discoverable"
        value={value}
        disabled={save.isPending}
        onValueChange={(discoverable) => save.mutate({ ...cardOf(me), discoverable })}
        trackColor={{ true: t.c.accent, false: t.c.faint }}
        thumbColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  bio: { minHeight: 96, paddingTop: 12, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});
