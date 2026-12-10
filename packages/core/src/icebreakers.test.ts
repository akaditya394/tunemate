import { describe, expect, it } from "vitest";
import { buildTasteProfile, type TasteTrackInput } from "./taste/profile";
import { buildIcebreakers, pickIcebreakers } from "./icebreakers";

const NOW = new Date("2026-12-01");
const t = (name: string, artist: string, genres: string[], year: number | null): TasteTrackInput => ({
  name,
  albumArtUrl: null,
  releaseYear: year,
  isrc: null,
  artists: [{ name: artist, genres, imageUrl: null }],
});

const alex = buildTasteProfile(
  [
    t("Karma Police", "Radiohead", ["alternative rock"], 1997),
    t("No Surprises", "Radiohead", ["alternative rock"], 1997),
    t("Creep", "Radiohead", ["alternative rock"], 1992),
    t("Reptilia", "The Strokes", ["indie rock"], 2003),
    t("So What", "Miles Davis", ["jazz"], 1959),
    t("Blue in Green", "Miles Davis", ["jazz"], 1959),
    t("Take Five", "Dave Brubeck", ["jazz"], 1959),
  ],
  1,
  NOW,
);
const sam = buildTasteProfile(
  [
    t("Karma Police", "Radiohead", ["alternative rock"], 1997),
    t("No Surprises", "Radiohead", ["alternative rock"], 1997),
    t("Creep", "Radiohead", ["alternative rock"], 1992),
    t("One More Time", "Daft Punk", ["electronic", "house"], 2000),
    t("Strobe", "deadmau5", ["electronic", "progressive house"], 2009),
    t("Windowlicker", "Aphex Twin", ["electronic"], 1999),
  ],
  1,
  NOW,
);

describe("icebreakers", () => {
  it("only mentions artists and songs the two people really share", () => {
    const qs = buildIcebreakers(alex, sam);
    const text = qs.map((q) => q.text).join("\n");
    expect(text).toContain("We both love Radiohead.");
    expect(text).toContain("We have 3 songs in common.");
    expect(text).not.toContain("Miles Davis is all over"); // that's mine, not theirs
    // Sam's electronic side is a difference worth asking about.
    expect(qs.some((q) => q.kind === "different" && /electronic/.test(q.text))).toBe(true);
    // No invented artists.
    for (const name of ["Coldplay", "Taylor Swift"]) expect(text).not.toContain(name);
  });

  it("has unique keys and always offers open questions", () => {
    const qs = buildIcebreakers(alex, sam);
    expect(new Set(qs.map((q) => q.key)).size).toBe(qs.length);
    expect(buildIcebreakers(null, null).every((q) => q.kind === "open")).toBe(true);
  });

  it("mixes shared and different, and avoids recently shown questions", () => {
    const qs = buildIcebreakers(alex, sam);
    const first = pickIcebreakers(qs, new Set(), 3, 42);
    expect(first).toHaveLength(3);
    expect(first.some((q) => q.kind === "shared")).toBe(true);
    expect(first.some((q) => q.kind === "different")).toBe(true);
    const second = pickIcebreakers(qs, new Set(first.map((q) => q.key)), 3, 43);
    expect(second.some((q) => first.some((f) => f.key === q.key))).toBe(false);
  });

  it("falls back to already-shown questions when nothing fresh is left", () => {
    const qs = buildIcebreakers(null, null);
    const all = new Set(qs.map((q) => q.key));
    expect(pickIcebreakers(qs, all, 3, 1)).toHaveLength(3);
  });
});
