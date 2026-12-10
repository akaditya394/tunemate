/** "⋯" with Block and Report, on every profile and chat, worded like the website's safety menu. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { REPORT_REASONS, type ReportReason } from "@tunemate/core/api/people";
import { useBlock, useReport } from "@/api/mutations";
import { Button } from "./Button";
import { Field } from "./Field";
import { Sheet } from "./Sheet";
import { errorMessage } from "./States";
import { Text } from "./Text";
import { useTheme } from "./theme";

type Step = "menu" | "block" | "report";

export function Safety({ otherId, otherName, connectionId }: { otherId: string; otherName: string; connectionId?: string }) {
  const t = useTheme();
  const [step, setStep] = useState<Step | null>(null);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const block = useBlock();
  const report = useReport();
  const close = () => {
    setStep(null);
    setError(null);
    setDone(null);
    setDetails("");
  };

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Safety options" hitSlop={12} onPress={() => setStep("menu")} style={[styles.dots, { borderColor: t.night ? "rgba(255,255,255,0.2)" : t.c.ink }]}>
        <Text variant="mono" weight={600} size={16}>
          ⋯
        </Text>
      </Pressable>
      <Sheet open={step !== null} onClose={close}>
        {step === "menu" ? (
          <>
            <Text variant="kicker">Safety</Text>
            <Button kind="ghost" label={`Block ${otherName}`} onPress={() => setStep("block")} />
            <Button kind="ghost" label="Report" onPress={() => setStep("report")} />
            <Button kind="ghost" label="Close" onPress={close} />
          </>
        ) : step === "block" ? (
          <>
            <Text variant="headline" size={30}>
              Block {otherName}?
            </Text>
            <Text variant="small" tone="soft">
              {"You won't see each other in matches, they can't message you, and any chat is closed. They aren't notified."}
            </Text>
            {error && <Text variant="small" tone="red">{error}</Text>}
            <View style={styles.pair}>
              <Button kind="ghost" label="Cancel" onPress={close} style={styles.flex} />
              <Button
                label="Block"
                loading={block.isPending}
                loadingLabel="Blocking…"
                style={styles.flex}
                onPress={async () => {
                  try {
                    await block.mutateAsync(otherId);
                    close();
                    router.dismissTo("/");
                  } catch (e) {
                    setError(errorMessage(e));
                  }
                }}
              />
            </View>
          </>
        ) : step === "report" ? (
          done ? (
            <>
              <Text variant="standfirst">{done}</Text>
              <Button kind="ghost" label="Close" onPress={close} />
            </>
          ) : (
            <>
              <Text variant="headline" size={30}>
                Report {otherName}
              </Text>
              <Text variant="small" tone="soft">
                Reports are private. Our team reviews every one.
              </Text>
              <View accessibilityRole="radiogroup" style={styles.reasons}>
                {REPORT_REASONS.map((r) => {
                  const on = reason === r.id;
                  return (
                    <Pressable key={r.id} accessibilityRole="radio" accessibilityLabel={r.label} accessibilityState={{ checked: on }} onPress={() => setReason(r.id)} style={styles.reason}>
                      <View style={[styles.radio, { borderColor: on ? t.c.red : t.c.inkMuted }]}>{on && <View style={[styles.dot, { backgroundColor: t.c.red }]} />}</View>
                      <Text variant="small">{r.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Field label="Details" value={details} onChangeText={setDetails} multiline maxLength={1000} placeholder="Anything else we should know? (optional)" style={styles.details} />
              {error && <Text variant="small" tone="red">{error}</Text>}
              <View style={styles.pair}>
                <Button kind="ghost" label="Cancel" onPress={close} style={styles.flex} />
                <Button
                  label="Send report"
                  loading={report.isPending}
                  loadingLabel="Sending…"
                  style={styles.flex}
                  onPress={async () => {
                    setError(null);
                    try {
                      await report.mutateAsync({ otherId, reason, details: details.trim() || undefined, connectionId });
                      setDone("Thanks. Your report was sent. You can also block this person from the same menu.");
                    } catch (e) {
                      setError(errorMessage(e));
                    }
                  }}
                />
              </View>
            </>
          )
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dots: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  pair: { flexDirection: "row", gap: 10 },
  reasons: { gap: 2 },
  reason: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  details: { minHeight: 70, paddingTop: 10, textAlignVertical: "top" },
});
