import { describe, expect, it } from "vitest";
import { buildTasteProfile, nicheScore, type TasteTrackInput } from "./profile";
import { buildCorpusStats, scoreMatch } from "./scoring";

const NOW = new Date("2026-12-01");
const t = (name: string, artist: string, genres: string[], year: number | null, playlistId = "p1"): TasteTrackInput => ({
  name,
  albumArtUrl: null,
  releaseYear: year,
  isrc: null,
  playlistId,
  artists: [{ name: artist, genres, imageUrl: null }],
});

describe("duplicates", () => {
  it("counts a song once even when it's in several playlists or versions", () => {
    const p = buildTasteProfile(
      [
        t("Mr. Brightside", "The Killers", ["rock"], 2004, "p1"),
        t("Mr. Brightside (Remastered)", "Killers", ["rock"], 2004, "p2"),
        t("Mr. Brightside", "The Killers", ["rock"], 2004, "p3"),
      ],
      3,
      NOW,
    );
    expect(p.trackCount).toBe(1);
    expect(p.artists.killers.count).toBe(1);
    expect(p.repeatTracks[0].appearances).toBe(3);
  });
});

describe("cross-platform matching", () => {
  it("matches an Apple Music listener with a YouTube Music listener who share songs", () => {
    // Apple: fine genres + ISRCs. YouTube: coarse topic genres, "- Topic" channels, no ISRCs.
    const apple = buildTasteProfile(
      [
        { ...t("Do I Wanna Know?", "Arctic Monkeys", ["Alternative", "Music"], 2013), isrc: "GBCEL1300362" },
        { ...t("505", "Arctic Monkeys", ["Alternative"], 2007), isrc: "GBCEL0700074" },
        { ...t("Electric Feel", "MGMT", ["Alternative"], 2007), isrc: "USSM10704541" },
      ],
      1,
      NOW,
    );
    const youtube = buildTasteProfile(
      [
        t("Do I Wanna Know? (Official Video)", "Arctic Monkeys - Topic", ["indie", "rock"], 2013),
        t("505", "Arctic Monkeys - Topic", ["indie"], 2007),
        t("Electric Feel", "MGMTVEVO", ["indie"], 2007),
      ],
      1,
      NOW,
    );
    const stranger = buildTasteProfile([t("Moonlight Sonata", "Beethoven", ["classical"], 1801)], 1, NOW);
    const stats = buildCorpusStats([apple, youtube, stranger]);
    const m = scoreMatch(apple, youtube, stats);
    expect(m.sharedTrackCount).toBe(3);
    expect(m.sharedArtistCount).toBe(2);
    expect(m.sharedGenres).toContain("indie & alternative");
    // Same songs on both sides, but only three of them: a clear match, held back for lack of evidence.
    expect(m.score).toBeGreaterThan(40);
    expect(m.components.tracks).toBeCloseTo(1);
    expect(m.score).toBeGreaterThan(scoreMatch(apple, stranger, stats).score + 30);
    expect(m.reasons).toContain("Have 3 songs in common");
  });
});

describe("Musical DNA", () => {
  it("scores nostalgia from release years and withholds it with too few dated songs", () => {
    const old = buildTasteProfile(
      ["A", "B", "C", "D", "E", "F"].map((n, i) => t(n, `Artist ${i}`, ["rock"], 1975 + i)),
      1,
      NOW,
    );
    expect(old.dna.nostalgia).toBe(100);
    expect(old.personality.id).toBe("nostalgic-soul");
    const undated = buildTasteProfile([t("A", "X", ["rock"], null)], 1, NOW);
    expect(undated.dna.nostalgia).toBeNull();
  });

  it("calls a wide-ranging library a Genre Hopper", () => {
    const genres = ["rock", "jazz", "hip hop", "classical", "reggae", "country", "metal", "latin"];
    const p = buildTasteProfile(
      genres.flatMap((g, i) => [t(`${g} one`, `${g} artist ${i}`, [g], 2020), t(`${g} two`, `${g} other ${i}`, [g], 2021)]),
      1,
      NOW,
    );
    expect(p.dna.diversity).toBeGreaterThanOrEqual(70);
    expect(p.personality.id).toBe("genre-hopper");
  });

  it("guesses languages only from evidence", () => {
    const p = buildTasteProfile([t("Tum Hi Ho", "Arijit Singh", ["filmi"], 2013), t("Yellow", "Coldplay", ["rock"], 2000)], 1, NOW);
    expect(p.languages).toEqual({ Hindi: 1 });
    expect(p.languageCoverage).toBe(0.5);
  });

  it("only scores niche taste once there are enough listeners", () => {
    expect(nicheScore(["a"], new Map([["a", 1]]), 3)).toBeNull();
    expect(nicheScore(["a", "b"], new Map([["a", 1], ["b", 9]]), 20)).toBe(50);
  });
});
