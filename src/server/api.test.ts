import { describe, expect, it } from "vitest";
import { bearerToken, route } from "./api";

const req = (headers: Record<string, string> = {}) => new Request("http://localhost/api/v1/me", { headers });

describe("api/v1 auth", () => {
  it("reads only a well-formed bearer token", () => {
    expect(bearerToken(req({ authorization: "Bearer abc.def-ghi_jkl" }))).toBe("abc.def-ghi_jkl");
    expect(bearerToken(req({ authorization: "bearer abc" }))).toBe("abc");
    expect(bearerToken(req())).toBeNull();
    expect(bearerToken(req({ authorization: "Basic abc" }))).toBeNull();
    expect(bearerToken(req({ authorization: "Bearer abc def" }))).toBeNull();
    expect(bearerToken(req({ cookie: "sb-access-token=abc" }))).toBeNull();
  });

  it("answers 401 with a JSON error before running the handler when there's no token", async () => {
    let ran = false;
    const handler = route(async () => {
      ran = true;
      return new Response("nope");
    });
    const res = await handler(req(), { params: Promise.resolve({}) });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Sign in to continue.", code: "unauthorized" });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(ran).toBe(false);
  });
});
