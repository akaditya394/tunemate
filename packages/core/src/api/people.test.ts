import { describe, expect, it } from "vitest";
import { checkMessage, deskCopy, MESSAGE_MAX, parseMatchSort, REPORT_REASONS } from "./people";
import { buildTasteProfile, type TasteTrackInput } from "../taste/profile";
import { memberDna, personalityLabel, sleeveArt } from "../taste/summary";

const t = (name: string, artist: string, playlistId: string, art: string | null = null): TasteTrackInput => ({
  name,
  albumArtUrl: art,
  releaseYear: 2010,
  isrc: null,
  playlistId,
  artists: [{ name: artist, genres: ["indie"], imageUrl: null }],
});

describe("match sort", () => {
  it("accepts known sorts and falls back to best match", () => {
    expect(parseMatchSort("artists")).toBe("artists");
    expect(parseMatchSort("songs")).toBe("songs");
    expect(parseMatchSort("nope")).toBe("score");
    expect(parseMatchSort(null)).toBe("score");
  });
});

describe("desk wording", () => {
  it("matches the web's labels, plurals and issue numbering", () => {
    expect(deskCopy({ kind: "requests", count: 1 }).label).toBe("Request");
    expect(deskCopy({ kind: "requests", count: 3 }).label).toBe("Requests");
    expect(deskCopy({ kind: "tapes", count: 2 }).label).toBe("New tapes");
    expect(deskCopy({ kind: "weekly", count: 7 }).count).toBe("No.07");
    expect(deskCopy({ kind: "turn", count: 1 }).tone).toBe("yellow");
  });
});

describe("messages", () => {
  it("rejects empty and too-long messages with the web's wording", () => {
    expect(checkMessage("   ")).toBe("Message is empty.");
    expect(checkMessage("x".repeat(MESSAGE_MAX + 1))).toBe("Message is too long.");
    expect(checkMessage("  " + "x".repeat(MESSAGE_MAX) + "  ")).toBeNull();
  });
  it("has the five report reasons the database accepts", () => {
    expect(REPORT_REASONS.map((r) => r.id)).toEqual(["spam", "harassment", "inappropriate", "fake", "other"]);
  });
});

describe("member DNA view", () => {
  const profile = buildTasteProfile(
    [t("A", "One", "p1", "https://img/a"), t("A", "One", "p2", "https://img/a"), t("B", "Two", "p1", "https://img/b"), t("C", "Three", "p1")],
    2,
    new Date("2026-12-01"),
  );

  it("is null without analysed songs", () => {
    expect(memberDna(null)).toBeNull();
    expect(memberDna({ ...profile, trackCount: 0 })).toBeNull();
  });

  it("shows repeats first, caps lists, and never carries the full profile", () => {
    const dna = memberDna(profile)!;
    expect(dna.favouritesAreRepeats).toBe(true);
    expect(dna.favouriteTracks.map((x) => x.name)).toEqual(["A"]);
    expect(dna.topArtists.length).toBeLessThanOrEqual(6);
    expect(Object.keys(dna)).not.toContain("tracks");
    expect(Object.keys(dna)).not.toContain("artists");
  });

  it("orders sleeves by how many playlists a song is in, skipping songs without art", () => {
    const art = sleeveArt(profile);
    expect(art.map((a) => a.url)).toEqual(["https://img/a", "https://img/b"]);
    expect(personalityLabel(profile)).toBe(`${profile.personality.emoji} ${profile.personality.name}`);
  });
});
