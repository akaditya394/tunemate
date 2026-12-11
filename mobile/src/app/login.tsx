import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { env } from "@/lib/env";
import { callbackUrl, signInWithGoogle } from "@/lib/auth";
import { describePasswordError } from "@tunemate/core/auth/errors";
import { supabase } from "@/lib/supabase";
import { Ambient } from "@/ui/Ambient";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Glass } from "@/ui/Glass";
import { Text } from "@/ui/Text";
import { openPolicy } from "@/ui/PolicyLinks";
import { Vinyl } from "@/ui/Vinyl";
import { useTheme } from "@/ui/theme";

function GoogleMark() {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
    </View>
  );
}

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const signup = mode === "signup";

  async function submit() {
    setError(null);
    setNotice(null);
    if (signup && !name.trim()) return setError("Tell us what people should call you.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Passwords are at least 8 characters.");
    setLoading(true);
    if (signup) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: name.trim() }, emailRedirectTo: callbackUrl() },
      });
      setLoading(false);
      if (error) return setError(describePasswordError(error));
      if (!data.session) setNotice("Check your inbox to confirm your email, then log in.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (error) setError(describePasswordError(error));
    }
    // On success the session changes and the router moves to the app by itself.
  }

  async function google() {
    setError(null);
    setGoogleLoading(true);
    const err = await signInWithGoogle();
    setGoogleLoading(false);
    if (err) setError(err);
  }

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: t.c.paper }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Ambient />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <Text variant="headline" size={30} style={styles.brand}>
          Tune<Text variant="headline" size={30} tone="red">mate</Text>
        </Text>
        <View>
          <View style={[styles.badge, { backgroundColor: t.c.yellow, borderColor: t.c.vinyl }]}>
            <Text variant="label" size={10} style={{ color: t.c.vinyl }}>
              {signup ? "Members wanted" : "Members only"}
            </Text>
          </View>
          <Glass tier="float" style={styles.card}>
            <View style={[styles.cardHead, { backgroundColor: t.c.red }]}>
              <View style={styles.flex}>
                <Text variant="label" size={10} tone="cream">
                  TuneMate listening club
                </Text>
                <Text variant="headline" size={40} tone="cream" style={styles.mt4}>
                  {signup ? "Get your card" : "Welcome back"}
                </Text>
              </View>
              <Vinyl size={40} spin />
            </View>
            <View style={styles.body}>
              <Text variant="standfirst">{signup ? "Takes under a minute. Bring a playlist." : "Your people missed you. Probably."}</Text>

              {env.googleAuth && (
                <>
                  <Button kind="ghost" label="Continue with Google" loading={googleLoading} loadingLabel="Opening Google…" icon={<GoogleMark />} onPress={google} style={styles.mt20} />
                  <View style={styles.or}>
                    <View style={[styles.rule, { borderColor: t.c.inkFaint }]} />
                    <Text variant="label" tone="muted">
                      or
                    </Text>
                    <View style={[styles.rule, { borderColor: t.c.inkFaint }]} />
                  </View>
                </>
              )}

              <View style={[styles.form, !env.googleAuth && styles.mt20]}>
                {signup && <Field label="Name on the card" value={name} onChangeText={setName} maxLength={50} placeholder="What should people call you?" autoComplete="name" />}
                <Field
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  hint={signup ? "Never shown to other users." : undefined}
                />
                <Field
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete={signup ? "new-password" : "current-password"}
                  textContentType={signup ? "newPassword" : "password"}
                  onSubmitEditing={submit}
                />
                {!signup && (
                  <Text
                    variant="small"
                    tone="red"
                    weight={600}
                    accessibilityRole="link"
                    accessibilityHint="Opens the TuneMate website to email you a reset link"
                    // Resetting happens on the website, where the emailed link lands; then sign in here with the new password.
                    onPress={() => WebBrowser.openBrowserAsync(`${env.apiUrl}/login?mode=reset`)}
                    style={styles.forgot}
                  >
                    Forgot your password?
                  </Text>
                )}
                {signup && (
                  <Text variant="small" tone="muted">
                    By creating an account you confirm you&apos;re 18 or over and agree to the{" "}
                    <Text variant="small" tone="ink" accessibilityRole="link" onPress={() => openPolicy("/terms")} style={styles.underline}>Terms</Text>,{" "}
                    <Text variant="small" tone="ink" accessibilityRole="link" onPress={() => openPolicy("/privacy")} style={styles.underline}>Privacy Policy</Text> and{" "}
                    <Text variant="small" tone="ink" accessibilityRole="link" onPress={() => openPolicy("/guidelines")} style={styles.underline}>Community Guidelines</Text>.
                  </Text>
                )}
                {error && (
                  <Text variant="small" tone="red" accessibilityLiveRegion="polite">
                    {error}
                  </Text>
                )}
                {notice && (
                  <Text variant="small" tone="soft" accessibilityLiveRegion="polite">
                    {notice}
                  </Text>
                )}
                <Button label={signup ? "Create account →" : "Log in →"} loading={loading} loadingLabel="Dropping the needle…" onPress={submit} />
              </View>

              <View style={styles.switch}>
                <Text variant="small" tone="soft">
                  {signup ? "Already a member?" : "New here?"}
                </Text>
                <Text
                  variant="small"
                  tone="red"
                  weight={600}
                  accessibilityRole="button"
                  onPress={() => {
                    setMode(signup ? "signin" : "signup");
                    setError(null);
                    setNotice(null);
                  }}
                  style={styles.link}
                >
                  {signup ? "Log in" : "Get a card"}
                </Text>
              </View>
            </View>
          </Glass>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  underline: { textDecorationLine: "underline" },
  forgot: { alignSelf: "flex-end", paddingVertical: 8 },
  fill: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 28 },
  brand: { alignSelf: "center" },
  badge: { position: "absolute", right: -4, top: -14, zIndex: 2, transform: [{ rotate: "6deg" }], borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 4 },
  card: { padding: 0 },
  cardHead: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 20, paddingTop: 22, paddingBottom: 16 },
  body: { padding: 20 },
  mt4: { marginTop: 4 },
  mt20: { marginTop: 20 },
  or: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 18 },
  rule: { flex: 1, borderTopWidth: 1, borderStyle: "dashed" },
  form: { gap: 16 },
  switch: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 22 },
  link: { textDecorationLine: "underline" },
});
