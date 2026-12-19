import { describe, expect, it } from "vitest";
import { buildTasteProfile, type TasteTrackInput } from "./profile";
import { aboveTypical, buildCorpusStats, cosine, histogramIntersection, idf, scoreMatch } from "./scoring";
import { trackKey } from "../music/normalize";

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

const tracksOf = (seed: string, genre: string, n: number, year = 2015) => Array.from({ length: n }, (_, i) => t(`${seed} song ${i}`, `${seed} artist ${i}`, [genre], year));
const library = (seed: string, genre: string, n: number, year?: number) => buildTasteProfile(tracksOf(seed, genre, n, year), 1);
/** Six listeners with the same genre and era but entirely different artists. */
const crowd = Array.from({ length: 6 }, (_, i) => library(`Crowd${i}`, "pop", 30));

describe("primitives", () => {
  it("cosine is 1 for the same mix at any size and 0 for disjoint vectors", () => {
    const v = (o: Record<string, number>) => new Map(Object.entries(o));
    expect(cosine(v({ a: 2, b: 1 }), v({ a: 4, b: 2 }))).toBeCloseTo(1);
    expect(cosine(v({ a: 1 }), v({ b: 1 }))).toBe(0);
    expect(cosine(v({}), v({ b: 1 }))).toBe(0);
  });
  it("a broad signal counts only beyond the typical pair", () => {
    expect(aboveTypical(0.6, 0.6)).toBe(0);
    expect(aboveTypical(0.3, 0.6)).toBe(0);
    expect(aboveTypical(0.8, 0.6)).toBeCloseTo(0.5);
    expect(aboveTypical(1, 0.6)).toBe(1);
    expect(aboveTypical(null, 0.6)).toBeNull();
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
    const big = library("Same", "indie rock", 30);
    expect(scoreMatch(big, big, buildCorpusStats([big, big, ...crowd])).score).toBe(100);
  });

  it("is less sure about tiny libraries, and says so", () => {
    const tiny = library("Same", "indie rock", 4);
    const r = scoreMatch(tiny, tiny, buildCorpusStats([tiny, tiny, ...crowd]));
    expect(r.score).toBeLessThan(70);
    expect(r.reasons!.join()).toMatch(/Early read/);
    const big = library("Same", "indie rock", 30);
    expect(scoreMatch(big, big, buildCorpusStats([big, big, ...crowd])).reasons!.join()).not.toMatch(/Early read/);
  });

  it("doesn't reward two people for a genre and era everyone here shares", () => {
    const [x, y] = crowd; // same genre, same decade, no artist in common
    expect(scoreMatch(x, y, buildCorpusStats(crowd)).score).toBeLessThan(15);
  });

  it("still finds kindred taste without a single shared artist", () => {
    const m1 = library("Riff", "thrash metal", 30, 1986);
    const m2 = library("Doom", "thrash metal", 30, 1984);
    const st = buildCorpusStats([m1, m2, ...crowd]);
    expect(scoreMatch(m1, m2, st).sharedArtistCount).toBe(0);
    expect(scoreMatch(m1, m2, st).score).toBeGreaterThan(50);
    expect(scoreMatch(m1, m2, st).score).toBeGreaterThan(scoreMatch(m1, crowd[0], st).score + 30);
  });

  it("ranks one shared rarity above one shared hit", () => {
    const withArtist = (name: string, seed: string) => buildTasteProfile([...tracksOf(seed, "pop", 30), t("X", name, ["pop"], 2015)], 1);
    const [hit1, hit2, rare1, rare2] = [withArtist("Big Star", "P"), withArtist("Big Star", "Q"), withArtist("Cult Act", "R"), withArtist("Cult Act", "S")];
    const others = Array.from({ length: 6 }, (_, i) => withArtist("Big Star", `O${i}`));
    const st = buildCorpusStats([hit1, hit2, rare1, rare2, ...others]);
    expect(scoreMatch(rare1, rare2, st).raw).toBeGreaterThan(scoreMatch(hit1, hit2, st).raw);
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
