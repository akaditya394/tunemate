import { describe, expect, it } from "vitest";
import { checkSongList, MAX_SONGS_PER_LIST, parseSongList } from "./song-list";

describe("parseSongList", () => {
  it("reads the common ways people write a song", () => {
    const { songs, unread } = parseSongList("1. Yellow - Coldplay\n• Tum Hi Ho – Arijit Singh\n\nStand by Me by Ben E. King\n295 - Sidhu Moose Wala");
    expect(unread).toEqual([]);
    expect(songs).toEqual([
      { title: "Yellow", artist: "Coldplay" },
      { title: "Tum Hi Ho", artist: "Arijit Singh" },
      { title: "Stand by Me", artist: "Ben E. King" },
      { title: "295", artist: "Sidhu Moose Wala" },
    ]);
  });
  it("leaves hyphenated names alone and splits at the last separator", () => {
    expect(parseSongList("Empire State of Mind - Live - Jay-Z").songs).toEqual([{ title: "Empire State of Mind - Live", artist: "Jay-Z" }]);
  });
  it("drops repeats and reports lines without an artist", () => {
    const r = parseSongList("Yellow - Coldplay\nyellow - coldplay\nWonderwall");
    expect(r.songs).toHaveLength(1);
    expect(r.unread).toEqual(["Wonderwall"]);
  });
});

describe("checkSongList", () => {
  it("explains what's wrong", () => {
    expect(checkSongList("  ")).toMatch(/at least one/);
    expect(checkSongList("Wonderwall")).toMatch(/Wonderwall/);
    expect(checkSongList(Array.from({ length: MAX_SONGS_PER_LIST + 1 }, (_, i) => `Song ${i} - Artist`).join("\n"))).toMatch(/up to 50/);
    expect(checkSongList("Yellow - Coldplay")).toBeNull();
  });
});
