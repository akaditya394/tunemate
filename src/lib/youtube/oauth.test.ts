import { beforeAll, describe, expect, it } from "vitest";
import { isAllowedAppReturn, readAppState, signAppState } from "./oauth";

const ME = "6a18234e-3796-4548-a38a-f0b7ee5dbee0";
const BACK = "tunemate://music/youtube";

beforeAll(() => {
  // A throwaway key for the test run only.
  process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
});

describe("app connect state", () => {
  it("round-trips the member and return address", () => {
    expect(readAppState(signAppState(ME, BACK))).toEqual({ userId: ME, returnTo: BACK });
  });

  it("rejects a state whose contents were changed", () => {
    const [prefix, payload, sig] = signAppState(ME, BACK).split(".");
    const other = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, "base64url").toString()), u: "someone-else" })).toString("base64url");
    expect(readAppState(`${prefix}.${other}.${sig}`)).toBeNull();
    expect(readAppState(`${prefix}.${payload}.${sig.slice(0, -2)}xx`)).toBeNull();
  });

  it("expires after ten minutes", () => {
    const t0 = Date.now();
    const s = signAppState(ME, BACK, t0);
    expect(readAppState(s, t0 + 9 * 60_000)).not.toBeNull();
    expect(readAppState(s, t0 + 11 * 60_000)).toBeNull();
  });

  it("rejects a state signed with a different key", () => {
    const s = signAppState(ME, BACK);
    const saved = process.env.TOKEN_ENCRYPTION_KEY;
    process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    expect(readAppState(s)).toBeNull();
    process.env.TOKEN_ENCRYPTION_KEY = saved;
  });

  it("only forwards to the app, never to an arbitrary website", () => {
    expect(isAllowedAppReturn("tunemate://music/youtube")).toBe(true);
    expect(isAllowedAppReturn("exp://192.168.1.5:8081/--/music/youtube")).toBe(true);
    expect(isAllowedAppReturn("https://evil.example/steal")).toBe(false);
    expect(isAllowedAppReturn("javascript:alert(1)")).toBe(false);
    expect(readAppState(signAppState(ME, "https://evil.example/steal"))).toBeNull();
  });
});
