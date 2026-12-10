/** Runs the real scoring over the demo seed users (no DB) to make sure the demo tells a sensible story. */
import { describe, expect, it } from "vitest";
import { ARTISTS, USERS } from "../../../../scripts/seed-data";
import { buildTasteProfile } from "./profile";
import { buildCorpusStats, scoreMatch } from "./scoring";

const profiles = new Map(
  USERS.map((u) => [
    u.slug,
    buildTasteProfile(
      u.playlists.flatMap((p) =>
        p.tracks.map(([name, keys, year]) => ({
          name,
          albumArtUrl: null,
          releaseYear: year,
          isrc: null,
          artists: keys.map((k) => ({ name: ARTISTS[k].name, genres: ARTISTS[k].genres, imageUrl: null })),
        })),
      ),
      u.playlists.length,
    ),
  ]),
);
const stats = buildCorpusStats([...profiles.values()]);
const score = (a: string, b: string) => scoreMatch(profiles.get(a)!, profiles.get(b)!, stats);
const ranking = (slug: string) =>
  USERS.filter((u) => u.slug !== slug)
    .map((u) => ({ slug: u.slug, ...score(slug, u.slug) }))
    .sort((x, y) => y.score - x.score);

describe("seed data matching", () => {
  it("prints the score matrix", () => {
    const rows = USERS.map((u) => {
      const r = ranking(u.slug);
      return `${u.slug.padEnd(7)} → ${r.slice(0, 3).map((x) => `${x.slug} ${x.score}%`).join(", ")}  … ${r.at(-1)!.slug} ${r.at(-1)!.score}%`;
    });
    console.log("\n" + rows.join("\n"));
    console.log(`\npriya↔aarav: ${score("priya", "aarav").explanation}`);
    console.log(`maya↔leo:    ${score("maya", "leo").explanation}`);
    for (const [x, y] of [["priya", "zara"], ["priya", "sofia"], ["priya", "marcus"], ["priya", "elena"], ["sofia", "elena"]]) {
      console.log(`${x}↔${y}: ${score(x, y).explanation}`);
    }
  });

  it("puts same-scene listeners on top", () => {
    expect(ranking("priya")[0].slug).toBe("aarav");
    expect(["leo", "priya"]).toContain(ranking("maya")[0].slug);
    expect(["marcus"]).toContain(ranking("zara")[0].slug);
  });

  it("never explains a match with the global hits when something rarer is shared", () => {
    for (const a of USERS) {
      for (const b of USERS) {
        if (a.slug >= b.slug) continue;
        const e = score(a.slug, b.slug).explanation;
        if (e.startsWith("Mostly the big hits")) continue;
        expect(e, `${a.slug}↔${b.slug}`).not.toMatch(/The Weeknd|Dua Lipa|Ed Sheeran/);
      }
    }
  });

  it("keeps different scenes far apart despite shared global hits", () => {
    expect(score("sofia", "elena").score).toBeLessThan(35);
    expect(score("sofia", "aarav").score).toBeLessThan(score("priya", "aarav").score);
  });
});
