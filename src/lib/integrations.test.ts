import { describe, expect, it, beforeAll, vi } from "vitest";
import { randomBytes } from "node:crypto";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));

describe("token encryption", () => {
  beforeAll(() => {
    process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  });

  it("round-trips and never stores the plaintext", async () => {
    const { encryptJson, decryptJson } = await import("./crypto");
    const secret = { accessToken: "ya29.secret-value", refreshToken: "1//refresh" };
    const box = encryptJson(secret);
    expect(box).not.toContain("secret-value");
    expect(box.startsWith("v1.")).toBe(true);
    expect(decryptJson(box)).toEqual(secret);
    expect(encryptJson(secret)).not.toBe(box); // fresh IV every time
  });

  it("rejects tampered ciphertext", async () => {
    const { encryptJson, decryptJson } = await import("./crypto");
    const parts = encryptJson({ accessToken: "x" }).split(".");
    const data = Buffer.from(parts[3], "base64url");
    data[0] ^= 1;
    parts[3] = data.toString("base64url");
    expect(() => decryptJson(parts.join("."))).toThrow();
  });
});

describe("Apple Music links", () => {
  // Cold-importing the ingest module graph can exceed the default 5s on a parallel run.
  it("are recognised but not imported, with a pointer to YouTube Music", { timeout: 20_000 }, async () => {
    const { parsePlaylistUrl } = await import("./music/providers");
    const { importPlaylistFromUrl } = await import("./music/ingest");
    expect(parsePlaylistUrl("https://music.apple.com/in/playlist/bollywood-hits/pl.d60caf02fcce4d7e9788fe01243b7c2c")).toMatchObject({ platform: "apple" });
    await expect(importPlaylistFromUrl("u", "https://music.apple.com/in/playlist/x/pl.abc")).rejects.toThrow(/YouTube Music/);
  });
});