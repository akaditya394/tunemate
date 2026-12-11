import { describe, expect, it } from "vitest";
import { writeBrief } from "./brief";
import { buildTasteProfile, type TasteTrackInput } from "./profile";

const NOW = new Date("2026-12-01");
const t = (name: string, artist: string, genres: string[], year: number | null, playlistId = "p1"): TasteTrackInput => ({
  name,
  albumArtUrl: null,
  releaseYear: year,
  isrc: null,
  playlistId,
  artists: [{ name: artist, genres, imageUrl: null }],
});

const oldFilmi = [
  t("Chura Liya Hai Tumne", "Asha Bhosle", ["filmi"], 1973, "p1"),
  t("Chura Liya Hai Tumne (Remastered)", "Asha Bhosle", ["filmi"], 1973, "p2"),
  t("Mere Sapnon Ki Rani", "Kishore Kumar", ["filmi"], 1969),
  t("Roop Tera Mastana", "Kishore Kumar", ["filmi"], 1969),
  t("Pal Pal Dil Ke Paas", "Kishore Kumar", ["filmi"], 1973),
  t("Yeh Shaam Mastani", "Kishore Kumar", ["filmi"], 1971),
  t("Dum Maro Dum", "Asha Bhosle", ["filmi"], 1971),
  t("Piya Tu Ab To Aaja", "Asha Bhosle", ["filmi"], 1971),
  t("Lag Jaa Gale", "Lata Mangeshkar", ["filmi"], 1964),
  t("Tere Bina Zindagi Se", "Lata Mangeshkar", ["filmi"], 1975),
  t("Kahin Door Jab Din Dhal Jaye", "Mukesh", ["filmi"], 1971),
  t("Chaudhvin Ka Chand", "Mohammed Rafi", ["filmi"], 1960),
];

describe("writeBrief", () => {
  it("writes a few sentences grounded in the crate", () => {
    const p = buildTasteProfile(oldFilmi, 2, NOW);
    const brief = writeBrief(p)!;
    expect(p.personality.id).toBe("nostalgic-soul");
    expect(brief).toBeTruthy();
    // Facts it may use, and nothing it can't back up.
    expect(brief).toMatch(/1970s|1960s/);
    expect(brief).toMatch(/Kishore Kumar|Asha Bhosle/);
    expect(brief).toContain("“Chura Liya Hai Tumne”");
    const sentences = brief.split(/(?<=[.!?])\s+/);
    expect(sentences.length).toBeGreaterThanOrEqual(3);
    expect(sentences.length).toBeLessThanOrEqual(6);
  });

  it("gives the same crate the same words every time", () => {
    expect(writeBrief(buildTasteProfile(oldFilmi, 2, NOW))).toBe(writeBrief(buildTasteProfile(oldFilmi, 2, NOW)));
  });

  it("stays quiet when there isn't enough to go on", () => {
    expect(writeBrief(buildTasteProfile(oldFilmi.slice(0, 4), 1, NOW))).toBeNull();
    expect(writeBrief(null)).toBeNull();
  });

  it("doesn't quote messy video titles", () => {
    const p = buildTasteProfile(
      [
        ...oldFilmi.slice(2),
        t("A Very Long Song Title That Goes On And On Forever And Ever", "Mukesh", ["filmi"], 1970, "p1"),
        t("A Very Long Song Title That Goes On And On Forever And Ever", "Mukesh", ["filmi"], 1970, "p2"),
      ],
      2,
      NOW,
    );
    expect(writeBrief(p)).not.toContain("Forever And Ever");
  });
});
