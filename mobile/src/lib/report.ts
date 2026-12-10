/**
 * Send a crash to the website's /api/v1/errors (stored in client_errors). Fire and forget: reporting must
 * never cause a second failure. Signed in, the report carries the member's id; signed out it still goes.
 */
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { Platform } from "react-native";
import { env } from "./env";
import { supabase } from "./supabase";

const appVersion = () => `${Constants.expoConfig?.version ?? "?"} · ${Updates.channel || "dev"} · ${Updates.updateId?.slice(0, 8) ?? "embedded"}`;

export async function reportError(error: unknown, where: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const e = error instanceof Error ? error : new Error(String(error));
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch(`${env.apiUrl}/api/v1/errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ platform: Platform.OS, message: e.message || e.name, stack: e.stack, where, appVersion: appVersion() }),
    });
  } catch {
    // Offline or the server is down: nothing more to do.
  }
}

/** Errors no screen caught (event handlers, timers): report them, then let React Native handle them as before. */
export function installGlobalErrorReporting() {
  const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler(): (e: unknown, fatal?: boolean) => void; setGlobalHandler(h: (e: unknown, fatal?: boolean) => void): void } };
  const eu = g.ErrorUtils;
  if (!eu || Platform.OS === "web") return;
  const previous = eu.getGlobalHandler();
  eu.setGlobalHandler((e, fatal) => {
    void reportError(e, fatal ? "global (fatal)" : "global");
    previous(e, fatal);
  });
}
