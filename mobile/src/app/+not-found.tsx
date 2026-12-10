import { router } from "expo-router";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";

export default function NotFound() {
  return (
    <Screen kicker="Error 404" title={["The record", "skipped"]} standfirst="This page doesn't exist, or it isn't yours to hear.">
      <Button label="Drop the needle back" onPress={() => router.replace("/")} />
    </Screen>
  );
}
