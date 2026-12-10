import { describe, expect, it } from "vitest";
import { capBins, classify, pickFamily, rareMax, seeded, type BinCandidate, type PoolStats } from "./classify";

const pool: PoolStats = { users: 20, familyShare: new Map([["pop", 0.4], ["jazz", 0.03], ["rock", 0.2]]), nowYear: 2026 };
const base: BinCandidate = {
  key: "t:x|y",
  title: "Some Song",
  artist: "Some Artist",
  artistKey: "some artist",
  year: 2015,
  family: "pop",
  durationMs: 200_000,
  owners: 1,
  artistOwners: 1,
  artistSongs: 8,
};

describe("dusty bins classification", () => {
  it("leaves out songs many members have", () => {
    expect(classify({ ...base, owners: 3 }, pool)).toBeNull();
  });

  it("stays empty while the community is too small for rarity to mean anything", () => {
    expect(classify(base, { ...pool, users: 2 })).toBeNull();
    expect(rareMax(4)).toBe(1);
    expect(rareMax(20)).toBe(2);
  });

  it("calls old rare songs forgotten classics", () => {
    expect(classify({ ...base, year: 1975 }, pool)?.category).toBe("forgotten_classic");
  });

  it("calls rare songs by widely-known artists deep cuts", () => {
    const r = classify({ ...base, artistOwners: 6 }, pool);
    expect(r?.category).toBe("deep_cut");
    expect(r?.reason).toContain("6 listeners");
  });

  it("calls songs by artists nobody else has underground", () => {
    expect(classify({ ...base, artistSongs: 2 }, pool)?.category).toBe("underground");
  });

  it("calls songs from under-represented genres rare finds", () => {
    expect(classify({ ...base, family: "jazz", artistOwners: 2, owners: 2 }, pool)?.category).toBe("rare_find");
  });

  it("does not call every unpopular song a hidden gem", () => {
    // Rare, but popular genre, superfan artist, no year: no reason to dig it up.
    expect(classify({ ...base, year: null }, pool)).toBeNull();
    // Rare with nothing unknown about it.
    expect(classify({ ...base, family: null }, pool)).toBeNull();
    expect(classify(base, pool)?.category).toBe("hidden_gem");
  });

  it("skips mixes, podcasts and very long uploads", () => {
    expect(classify({ ...base, title: "Lofi Full Album" }, pool)).toBeNull();
    expect(classify({ ...base, durationMs: 60 * 60_000 }, pool)).toBeNull();
    expect(classify({ ...base, artist: "Instrumental" }, pool)).toBeNull();
    expect(classify({ ...base, artist: "Various Artists" }, pool)).toBeNull();
  });

  it("picks the family most tags agree on, ties to the common one", () => {
    const pool = new Map([["pop", 800], ["latin", 15], ["rock", 170]]);
    expect(pickFamily(["latin", "pop", "rock"], pool)).toBe("pop");
    expect(pickFamily(["jazz", "jazz", "pop"], pool)).toBe("jazz");
    expect(pickFamily([null, null], pool)).toBeNull();
  });

  it("caps the bins when nearly everything is rare", () => {
    const rows = Array.from({ length: 900 }, (_, i) => ({ score: i }));
    const kept = capBins(rows, 1000);
    expect(kept).toHaveLength(350);
    expect(kept[0].score).toBe(899);
    expect(capBins(rows.slice(0, 40), 50)).toHaveLength(40);
  });

  it("writes grammatical reasons", () => {
    expect(classify({ ...base, family: "indie & alternative" }, { ...pool, familyShare: new Map([["indie & alternative", 0.2]]) })?.reason).toBe(
      "Filed under indie & alternative, from 2015, and only one listener here has it.",
    );
  });

  it("seeds deterministically", () => {
    expect(seeded("a:2026-01-01")).toBe(seeded("a:2026-01-01"));
    expect(seeded("a:2026-01-01")).not.toBe(seeded("b:2026-01-01"));
  });
});
