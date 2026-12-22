/** Connect / Accept / Request sent / Message, from the connection state the API reports (as the website's ConnectButton). */
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import type { ConnectionState } from "@tunemate/core/api/people";
import { useConnect, useRespond } from "@/api/mutations";
import { Button } from "./Button";
import { errorMessage } from "./States";
import { Text } from "./Text";

export function ConnectAction({ otherId, state }: { otherId: string; state: ConnectionState }) {
  const connect = useConnect();
  const respond = useRespond();
  const [error, setError] = useState<string | null>(null);
  if (state.kind === "unavailable") return null;
  if (state.kind === "connected") return <Button label="Message" onPress={() => router.push({ pathname: "/chat/[id]", params: { id: state.connectionId } })} />;
  if (state.kind === "outgoing") return <Button kind="ghost" label="Request sent" disabled onPress={() => {}} />;
  const run = async () => {
    setError(null);
    try {
      if (state.kind === "incoming") await respond.mutateAsync({ connectionId: state.connectionId, accept: true });
      else await connect.mutateAsync({ otherId });
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: 6 }}>
      <Button label={state.kind === "incoming" ? "Accept" : "Connect"} loading={connect.isPending || respond.isPending} onPress={run} />
      {error && (
        <Text variant="small" size={15} tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}
