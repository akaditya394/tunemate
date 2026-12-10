import { describe, expect, it } from "vitest";
import { checkConnection, formatLeft, possibleConnections, type SongFacts } from "./shared";

const prev: SongFacts = { title: "Thriller", artist: "Michael Jackson", year: 1982, artistKeys: ["michael jackson"], families: ["pop", "r&b & soul"] };

describe("exquisite corpse connections", () => {
  it("accepts a shared artist, including a featured one", () => {
    expect(checkConnection(prev, { ...prev, title: "Say Say Say", artistKeys: ["paul mccartney", "michael jackson"] }, "artist")).toBeNull();
    expect(checkConnection(prev, { ...prev, title: "Yesterday", artistKeys: ["the beatles"] }, "artist")).toMatch(/doesn't share an artist/);
  });

  it("checks genre families", () => {
    expect(checkConnection(prev, { ...prev, title: "Superstition", families: ["r&b & soul"] }, "genre")).toBeNull();
    expect(checkConnection(prev, { ...prev, title: "Enter Sandman", families: ["metal"] }, "genre")).toMatch(/same genre/);
    expect(checkConnection(prev, { ...prev, families: [] }, "genre")).toMatch(/don't know the genre/);
  });

  it("checks decades and explains missing years", () => {
    expect(checkConnection(prev, { ...prev, title: "Take On Me", year: 1985 }, "decade")).toBeNull();
    expect(checkConnection(prev, { ...prev, title: "Hey Ya!", year: 2003 }, "decade")).toBe("“Hey Ya!” is from the 2000s, but “Thriller” is from the 1980s.");
    expect(checkConnection({ ...prev, year: null }, prev, "decade")).toMatch(/don't know when “Thriller”/);
  });

  it("knows which links are possible", () => {
    expect(possibleConnections({ ...prev, year: null, families: [] })).toEqual({ artist: true, genre: false, decade: false });
  });

  it("formats deadlines", () => {
    expect(formatLeft(new Date(Date.now() + 5 * 3_600_000 + 60_000).toISOString())).toBe("5h left");
    expect(formatLeft(new Date(Date.now() - 1000).toISOString())).toBe("time's up");
    expect(formatLeft(null)).toBe("");
  });
});
