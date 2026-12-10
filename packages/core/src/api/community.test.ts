import { describe, expect, it } from "vitest";
import { authorOf, challengeStats, parseDay, takeHeat, toAuthors, type Submission, type Take } from "./community";

const take = (over: Partial<Take>): Take => ({
  id: "t",
  user_id: "u",
  body: "x".repeat(10),
  agree_count: 0,
  disagree_count: 0,
  comment_count: 0,
  hidden: false,
  created_at: "2026-12-10T00:00:00Z",
  ...over,
});

describe("takeHeat", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  it("ranks engagement, with comments counting double", () => {
    expect(takeHeat(take({ comment_count: 3 }), now)).toBeGreaterThan(takeHeat(take({ agree_count: 5 }), now));
  });
  it("lets newer takes overtake older pile-ons", () => {
    const old = take({ agree_count: 20, created_at: "2026-11-10T00:00:00Z" });
    const fresh = take({ agree_count: 5, created_at: "2026-12-10T10:00:00Z" });
    expect(takeHeat(fresh, now)).toBeGreaterThan(takeHeat(old, now));
  });
});

describe("parseDay", () => {
  it("accepts past days and refuses the future or junk", () => {
    expect(parseDay("2026-12-01", "2026-12-10")).toBe("2026-12-01");
    expect(parseDay("2026-12-11", "2026-12-10")).toBe("2026-12-10");
    expect(parseDay("yesterday", "2026-12-10")).toBe("2026-12-10");
    expect(parseDay(undefined, "2026-12-10")).toBe("2026-12-10");
  });
});

describe("authors", () => {
  it("falls back to an anonymous, unlinkable listener", () => {
    const authors = toAuthors(new Map([["a", { id: "a", display_name: "Ana", avatar_url: null, linkable: true }]]));
    expect(authorOf(authors, "a").display_name).toBe("Ana");
    expect(authorOf(authors, "gone")).toEqual({ id: "gone", display_name: "A listener", avatar_url: null, linkable: false });
  });
});

describe("challengeStats", () => {
  const sub = (id: string, songs: [string, string][], reactions = 0): Submission => ({
    id,
    user_id: id,
    created_at: "2026-12-10T00:00:00Z",
    challenge_tracks: songs.map(([title, artist], position) => ({ position, title, artist, track_id: null, art_url: null, url: null, note: null })),
    submission_reactions: Array.from({ length: reactions }, (_, i) => ({ user_id: `r${i}`, emoji: "🔥" })),
    submission_comments: [],
  });

  it("only names a top artist or song when more than one list picked it", () => {
    const s = challengeStats([sub("a", [["One", "X"]]), sub("b", [["Two", "Y"]])]);
    expect(s.topArtist).toBeNull();
    expect(s.topSong).toBeNull();
  });

  it("counts an artist once per list, and songs case-insensitively", () => {
    const s = challengeStats([
      sub("a", [["Song", "X"], ["Other", "X"]], 2),
      sub("b", [["song", "x"], ["Else", "X"]], 1),
    ]);
    expect(s.entries).toBe(2);
    expect(s.reactions).toBe(3);
    expect(s.topArtist).toEqual({ name: "X", lists: 2 });
    expect(s.topSong?.times).toBe(2);
  });
});
