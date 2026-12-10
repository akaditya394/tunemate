import { describe, expect, it } from "vitest";
import { buildTasteProfile, type TasteTrackInput } from "./profile";
import { buildCorpusStats, histogramIntersection, idf, scoreMatch, weightedJaccard } from "./scoring";
import { trackKey } from "@/lib/music/normalize";

function t(name: string, artist: string, genres: string[], year: number): TasteTrackInput {
  return { name, albumArtUrl: null, releaseYear: year, isrc: null, artists: [{ name: artist, genres, imageUrl: null }] };
}

// "Mainstream" tracks every user has.
const hits = [
  t("Blinding Lights", "The Weeknd", ["pop"], 2019),
  t("Shape of You", "Ed Sheeran", ["pop"], 2017),
  t("Levitating", "Dua Lipa", ["pop"], 2020),
];

const indieA = [
  t("Tum Hi Ho", "Arijit Singh", ["filmi"], 2013),
  t("Channa Mereya", "Arijit Singh", ["filmi"], 2016),
  t("Kasoor", "Prateek Kuhad", ["indian indie"], 2018),
  t("cold/mess", "Prateek Kuhad", ["indian indie"], 2018),
];
const indieB = [
  t("Agar Tum Saath Ho", "Arijit Singh", ["filmi"], 2015),
  t("Tum Hi Ho", "Arijit Singh", ["filmi"], 2013),
  t("Kasoor", "Prateek Kuhad", ["indian indie"], 2018),
];
const metal = [
  t("Master of Puppets", "Metallica", ["thrash metal"], 1986),
  t("Hallowed Be Thy Name", "Iron Maiden", ["heavy metal"], 1982),
];

const A = buildTasteProfile([...hits, ...indieA], 1);
const B = buildTasteProfile([...hits, ...indieB], 1);
const C = buildTasteProfile([...hits, ...metal], 1);
const D = buildTasteProfile([...hits], 1);
const others = Array.from({ length: 6 }, () => D);
const stats = buildCorpusStats([A, B, C, D, ...others]);

describe("primitives", () => {
  it("weighted Jaccard is 1 for identical and 0 for disjoint vectors", () => {
    expect(weightedJaccard({ a: 2, b: 1 }, { a: 4, b: 2 })).toBeCloseTo(1);
    expect(weightedJaccard({ a: 1 }, { b: 1 })).toBe(0);
  });
  it("histogram intersection compares shares", () => {
    expect(histogramIntersection({ "2010s": 1 }, { "2010s": 5 })).toBeCloseTo(1);
    expect(histogramIntersection({ "2010s": 1, "1980s": 1 }, { "2010s": 1 })).toBeCloseTo(0.5);
  });
  it("idf down-weights items everyone has", () => {
    expect(idf(10, 10)).toBeLessThan(idf(2, 10));
    expect(idf(10, 10)).toBeCloseTo(1, 1);
  });
});

describe("scoreMatch", () => {
  it("scores shared niche taste above shared mainstream taste", () => {
    const ab = scoreMatch(A, B, stats);
    const ac = scoreMatch(A, C, stats);
    expect(ab.score).toBeGreaterThan(ac.score);
    expect(ab.score).toBeGreaterThan(50);
    expect(ab.sharedArtists[0].name).toBe("Arijit Singh");
  });

  it("does not give a perfect score for only sharing the global hits", () => {
    const cd = scoreMatch(C, D, stats);
    expect(cd.score).toBeLessThan(80);
  });

  it("is symmetric and stays in 0..100", () => {
    const ab = scoreMatch(A, B, stats);
    const ba = scoreMatch(B, A, stats);
    expect(ab.score).toBe(ba.score);
    expect(ab.score).toBeGreaterThanOrEqual(0);
    expect(ab.score).toBeLessThanOrEqual(100);
  });

  it("gives 100 for identical profiles", () => {
    expect(scoreMatch(A, A, stats).score).toBe(100);
  });

  it("explains the match with decade, genre and artist", () => {
    const ab = scoreMatch(A, B, stats);
    expect(ab.explanation).toMatch(/^You both love 2010s .+ and (Arijit Singh|Prateek Kuhad)$/);
    expect(ab.sharedTrackCount).toBeGreaterThanOrEqual(2);
  });

  it("doesn't credit chart hits in the explanation", () => {
    const cd = scoreMatch(C, D, stats);
    expect(cd.explanation).toMatch(/^Mostly the big hits in common, like /);
    expect(scoreMatch(A, B, stats).explanation).not.toMatch(/Weeknd|Dua Lipa|Ed Sheeran|\bpop\b/);
  });

  it("skips signals a user has no data for", () => {
    const noMeta = buildTasteProfile(
      [{ name: "Kasoor", albumArtUrl: null, releaseYear: null, isrc: null, artists: [{ name: "Prateek Kuhad", genres: [], imageUrl: null }] }],
      1,
    );
    const r = scoreMatch(A, noMeta, buildCorpusStats([A, noMeta]));
    expect(r.components.genres).toBeNull();
    expect(r.components.decades).toBeNull();
    expect(r.score).toBeGreaterThan(0);
  });
});

describe("trackKey", () => {
  it("collapses remasters and features", () => {
    expect(trackKey("Song (Remastered 2011)", "The Band", null)).toBe(trackKey("Song", "Band", null));
    expect(trackKey("Song feat. X", "Band", null)).toBe(trackKey("Song", "Band", null));
    // ISRCs are not the key: YouTube never supplies them, so an ISRC key would split platforms apart.
    expect(trackKey("Song", "Band", "usabc123")).toBe(trackKey("Song", "Band", null));
  });
});
