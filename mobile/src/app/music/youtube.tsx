/** tunemate://music/youtube: Google's answer when connecting YouTube Music lands here (Android opens it as a link). */
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { completeYouTube } from "@/lib/youtube";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { SECTION } from "@/ui/theme";
import { Loading } from "@/ui/States";
import { Text } from "@/ui/Text";

export default function YouTubeReturn() {
  const params = useLocalSearchParams<Record<string, string>>();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    completeYouTube(params).then(async (err) => {
      if (!live) return;
      if (err) return setError(err);
      await qc.invalidateQueries({ queryKey: ["playlists"] });
      router.replace({ pathname: "/crate", params: { add: "youtube" } });
    });
    return () => {
      live = false;
    };
    // The params are read once: Google's code works only once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!error) return <Loading label="Connecting YouTube Music…" />;
  return (
    <Screen section={SECTION.playlists} title="Couldn't connect" back="/crate">
      <View style={{ gap: 16 }}>
        <Text size={17} tone="soft">{error}</Text>
        <Button label="Back to your playlists" onPress={() => router.replace("/crate")} />
      </View>
    </Screen>
  );
}
