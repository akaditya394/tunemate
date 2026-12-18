import { describe, expect, it } from "vitest";
import { checkPlaylistPaste, checkProfile, extractPlaylistLinks, MAX_PLAYLISTS } from "./rules";

const PREFIX = "https://x.supabase.co/storage/v1/object/public/avatars/u1/";

describe("playlist paste rules", () => {
  it("keeps only link-like tokens, deduplicated", () => {
    expect(extractPlaylistLinks("check this https://open.spotify.com/playlist/abc, and https://open.spotify.com/playlist/abc music.youtube.com/playlist?list=x")).toEqual([
      "https://open.spotify.com/playlist/abc",
      "music.youtube.com/playlist?list=x",
    ]);
  });

  it("explains what's wrong with a paste", () => {
    expect(checkPlaylistPaste("   ", 0)).toMatch(/at least one/);
    expect(checkPlaylistPaste("my favourite songs", 0)).toMatch(/doesn't look like/);
    expect(checkPlaylistPaste(Array.from({ length: 6 }, (_, i) => `https://a.com/p/${i}`).join(" "), 0)).toMatch(/up to 5/);
    expect(checkPlaylistPaste("https://a.com/p/1", MAX_PLAYLISTS)).toMatch(new RegExp(`up to ${MAX_PLAYLISTS} playlists`));
    expect(checkPlaylistPaste("https://a.com/p/1", 3)).toBeNull();
  });
});

describe("profile rules", () => {
  it("normalises empty optional fields to null", () => {
    expect(checkProfile({ display_name: "  Ana ", bio: "", city: " ", age: null, discoverable: true }, PREFIX)).toEqual({
      ok: true,
      value: { display_name: "Ana", bio: null, city: null, age: null, avatar_url: null, discoverable: true },
    });
  });

  it("rejects bad values with the same messages as the web form", () => {
    expect(checkProfile({ display_name: "" }, PREFIX)).toEqual({ ok: false, error: "Display name must be 1–50 characters." });
    expect(checkProfile({ display_name: "A", age: 17 }, PREFIX)).toMatchObject({ ok: false, error: expect.stringMatching(/18 to 100/) });
    expect(checkProfile({ display_name: "A", age: 30.5 }, PREFIX)).toMatchObject({ ok: false });
    expect(checkProfile({ display_name: "A", bio: "x".repeat(281) }, PREFIX)).toMatchObject({ ok: false });
    expect(checkProfile({ display_name: "A", avatar_url: "https://evil.example/a.png" }, PREFIX)).toEqual({ ok: false, error: "Invalid photo." });
    expect(checkProfile({ display_name: "A", avatar_url: PREFIX + "me.png" }, PREFIX)).toMatchObject({ ok: true });
  });
});
