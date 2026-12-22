/** tunemate://auth/callback: Google sign-in and email confirmation links land here. */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { completeFromUrl } from "@/lib/auth";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { Loading } from "@/ui/States";
import { Text } from "@/ui/Text";

export default function AuthCallback() {
  const params = useLocalSearchParams<Record<string, string>>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    completeFromUrl(params).then((err) => {
      if (!live) return;
      if (err) setError(err);
      else router.replace("/");
    });
    return () => {
      live = false;
    };
    // The params are read once: the link is single-use.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!error) return <Loading label="Signing you in…" />;
  return (
    <Screen title="Couldn't sign you in" back={false}>
      <View style={{ gap: 16 }}>
        <Text size={17} tone="soft">{error}</Text>
        <Button label="Back to sign in" onPress={() => router.replace("/login")} />
      </View>
    </Screen>
  );
}
