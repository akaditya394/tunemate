import { describe, expect, it } from "vitest";
import { isPushToken, isPushUrl, pushFor } from "./push";

const id = "4f1c2a3b-1111-4222-8333-944455566677";

describe("push", () => {
  it("accepts only Expo push tokens", () => {
    expect(isPushToken("ExponentPushToken[abc_DEF-123]")).toBe(true);
    expect(isPushToken("ExpoPushToken[abc]")).toBe(true);
    expect(isPushToken("ExponentPushToken[]")).toBe(false);
    expect(isPushToken("fcm-raw-token")).toBe(false);
    expect(isPushToken(42)).toBe(false);
  });

  it("words each event and links it to the right screen", () => {
    expect(pushFor({ kind: "request", from: "Ana", fromId: id })).toMatchObject({ title: "Ana wants to connect", url: `/member/${id}` });
    expect(pushFor({ kind: "accepted", from: "Ana", connectionId: id }).url).toBe(`/chat/${id}`);
    expect(pushFor({ kind: "mixtape", from: "Ana", mixtapeId: id, title: "Night drive" })).toMatchObject({ title: "Ana made you a mixtape", body: "📼 Night drive", url: `/mixtapes/${id}` });
  });

  it("keeps message previews to one short line", () => {
    const m = pushFor({ kind: "message", from: "Ana", connectionId: id, body: `hey\n\n${"la ".repeat(100)}` });
    expect(m.title).toBe("Ana");
    expect(m.body.startsWith("hey la")).toBe(true);
    expect(m.body.length).toBe(140);
    expect(m.body.endsWith("…")).toBe(true);
  });

  it("only opens app routes it produced", () => {
    expect(isPushUrl(`/chat/${id}`)).toBe(true);
    expect(isPushUrl("https://evil.example/chat")).toBe(false);
    expect(isPushUrl("/profile")).toBe(false);
  });
});
