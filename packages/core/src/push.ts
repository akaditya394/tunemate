/**
 * Push notifications: what each one says and where tapping it goes, shared by the server (which sends them)
 * and the app (which opens the link). Sent through Expo's push service, which delivers via Firebase on Android.
 */

/** Expo push tokens look like ExponentPushToken[xxxx] (older) or ExpoPushToken[xxxx]. */
export const isPushToken = (x: unknown): x is string => typeof x === "string" && x.length <= 200 && /^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$/.test(x);

/** POST /api/v1/push-tokens. DELETE takes { token } only. */
export interface PushTokenInput {
  token: string;
  platform: "android" | "ios";
}

/** The Android notification channel every TuneMate push uses. */
export const PUSH_CHANNEL = { id: "social", name: "Messages and requests" } as const;

export type PushEvent =
  | { kind: "request"; from: string; fromId: string }
  | { kind: "accepted"; from: string; connectionId: string }
  | { kind: "message"; from: string; connectionId: string; body: string }
  | { kind: "mixtape"; from: string; mixtapeId: string; title: string };

export interface PushMessage {
  title: string;
  body: string;
  /** An app route to open on tap. */
  url: string;
}

const MAX_BODY = 140;
const clip = (s: string) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > MAX_BODY ? `${one.slice(0, MAX_BODY - 1)}…` : one;
};

export function pushFor(e: PushEvent): PushMessage {
  switch (e.kind) {
    case "request":
      return { title: `${e.from} wants to connect`, body: "You're in tune. Say yes and the chat opens.", url: `/member/${e.fromId}` };
    case "accepted":
      return { title: `${e.from} said yes`, body: "Your chat is open. Break the silence with a banger.", url: `/chat/${e.connectionId}` };
    case "message":
      return { title: e.from, body: clip(e.body) || "Sent you a message", url: `/chat/${e.connectionId}` };
    case "mixtape":
      return { title: `${e.from} made you a mixtape`, body: `📼 ${clip(e.title)}`, url: `/mixtapes/${e.mixtapeId}` };
  }
}

/** Only app routes this module produces may be opened from a notification. */
export const isPushUrl = (x: unknown): x is string => typeof x === "string" && /^\/(member|chat|mixtapes)\/[0-9a-f-]{36}$/.test(x);
