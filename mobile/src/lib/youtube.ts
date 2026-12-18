/**
 * Connecting a YouTube account from the app (POST /api/v1/music/youtube/connect, then .../complete).
 *
 * Google signs the member in inside the system browser and returns to the website, which forwards
 * `code` and `state` to tunemate://music/youtube. The app then finishes the connection with its own
 * session; the server checks the state was issued to this same member.
 */
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { ConnectStart } from "@tunemate/core/api/v1";
import { api } from "@/api/client";
import { errorMessage } from "@/ui/States";

/** tunemate://music/youtube in builds (exp://…/--/music/youtube in Expo Go). */
export const youtubeReturnUrl = () => Linking.createURL("music/youtube");

// On Android the redirect both resolves the browser session and opens the music/youtube route.
// Google's code works once, so both paths share one completion.
const completions = new Map<string, Promise<string | null>>();

/** Finishes from what came back on the return URL. Returns an error to show, or null when connected. */
export function completeYouTube(params: Record<string, string | undefined>): Promise<string | null> {
  if (params.error) return Promise.resolve(params.error === "cancelled" ? "Cancelled. Nothing was connected." : "Google said no. Try again.");
  const { code, state } = params;
  if (!code || !state) return Promise.resolve("Google didn't send everything back. Try connecting again.");
  if (!completions.has(code)) {
    completions.set(
      code,
      api("POST", "/music/youtube/complete", { code, state }).then(
        () => null,
        (e) => errorMessage(e),
      ),
    );
  }
  return completions.get(code)!;
}

/**
 * Runs the whole connection. Resolves to `"connected"`, `"cancelled"` (the member closed the browser),
 * or an error message to show.
 */
export async function connectYouTube(): Promise<"connected" | "cancelled" | string> {
  const returnTo = youtubeReturnUrl();
  let start: ConnectStart;
  try {
    start = await api<ConnectStart>("POST", "/music/youtube/connect", { returnTo });
  } catch (e) {
    return errorMessage(e);
  }
  const res = await WebBrowser.openAuthSessionAsync(start.url, returnTo);
  if (res.type !== "success") return "cancelled";
  const params = Object.fromEntries(new URL(res.url).searchParams.entries());
  if (params.error === "cancelled") return "cancelled";
  return (await completeYouTube(params)) ?? "connected";
}
