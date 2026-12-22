import { router } from "expo-router";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";

export default function NotFound() {
  return (
    <Screen title="Nothing here" standfirst="This page doesn't exist, or it isn't yours to hear.">
      <Button label="Go to People" onPress={() => router.replace("/")} />
    </Screen>
  );
}
