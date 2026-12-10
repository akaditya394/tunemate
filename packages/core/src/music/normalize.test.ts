import { describe, expect, it } from "vitest";
import { artistKey, canonicalTrackKey, expandGenre, genreFamily, guessLanguage, trackTitleKey } from "./normalize";

describe("canonical track keys (cross-platform matching)", () => {
  const same = (a: [string, string], b: [string, string]) => expect(canonicalTrackKey(...a)).toBe(canonicalTrackKey(...b));

  it("matches an Apple Music title with its YouTube Music upload", () => {
    same(["Here Comes the Sun (Remastered 2009)", "The Beatles"], ["Here Comes The Sun - Remastered 2009", "Beatles"]);
    same(["Here Comes the Sun", "The Beatles"], ["Here Comes The Sun (Official Audio)", "The Beatles - Topic"]);
  });

  it("collapses featuring credits, deluxe, edits and explicit tags", () => {
    same(["Lose Yourself (feat. Someone)", "Eminem"], ["Lose Yourself", "Eminem"]);
    same(["Lose Yourself", "Eminem feat. Someone"], ["Lose Yourself", "Eminem"]);
    same(["Song [Deluxe Edition]", "Band"], ["Song", "Band"]);
    same(["Song - Radio Edit", "Band"], ["Song", "Band"]);
    same(["Song (Explicit)", "Band"], ["Song", "Band"]);
    same(["Kesariya (From \"Brahmastra\")", "Arijit Singh"], ["Kesariya", "Arijit Singh"]);
  });

  it("handles accents, ampersands and VEVO channels", () => {
    same(["Beyoncé Song", "Beyoncé"], ["Beyonce Song", "BeyonceVEVO"]);
    expect(artistKey("Simon & Garfunkel")).toBe(artistKey("Simon and Garfunkel"));
  });

  it("does not merge genuinely different songs", () => {
    expect(canonicalTrackKey("Yesterday", "The Beatles")).not.toBe(canonicalTrackKey("Yesterday", "Boyz II Men"));
    expect(canonicalTrackKey("Song 2", "Blur")).not.toBe(canonicalTrackKey("Song", "Blur"));
    expect(trackTitleKey("1979")).toBe("1979");
  });

  it("never splits a duo name on '&'", () => {
    expect(artistKey("Simon & Garfunkel")).toBe("simon and garfunkel");
  });
});

describe("genres", () => {
  it("splits combined platform genres and drops generic ones", () => {
    expect(expandGenre("Hip-Hop/Rap")).toEqual(["hip hop"]);
    expect(expandGenre("R&B/Soul")).toEqual(["r&b", "soul"]);
    expect(expandGenre("Music")).toEqual([]);
  });

  it("maps Apple and YouTube genres to the same family", () => {
    expect(genreFamily("Alternative")).toBe("indie & alternative");
    expect(genreFamily("indie")).toBe("indie & alternative");
    expect(genreFamily("hip hop")).toBe("hip hop");
    expect(genreFamily("Bollywood")).toBe("indian");
    expect(genreFamily("filmi")).toBe("indian");
    expect(genreFamily("K-Pop")).toBe("k-pop & asian pop");
    expect(genreFamily("Heavy Metal")).toBe("metal");
    expect(genreFamily("Rock")).toBe("rock");
  });
});

describe("language guesses", () => {
  it("uses the title script first", () => {
    expect(guessLanguage("तुम ही हो", [])).toBe("Hindi");
    expect(guessLanguage("봄날", [])).toBe("Korean");
    expect(guessLanguage("夜に駆ける", [])).toBe("Japanese");
  });
  it("recognises romanised Hindi and Punjabi titles without flagging English ones", () => {
    expect(guessLanguage("Tum Hi Ho", [])).toBe("Hindi");
    expect(guessLanguage("Tere Bina", ["asian music"])).toBe("Hindi");
    expect(guessLanguage("Ilahi", [])).toBe("Hindi");
    expect(guessLanguage("Dil Diyan Gallan", [])).toBe("Punjabi");
    expect(guessLanguage("Hey Jude", [])).toBeNull();
    expect(guessLanguage("Can't Hold Us", [])).toBeNull();
    expect(guessLanguage("We Are The Champions", [])).toBeNull();
  });
  it("keeps YouTube's broad 'Music of Asia' out of the K-pop family", () => {
    expect(genreFamily("asian music")).toBe("asian music");
  });
  it("falls back to telling genres and otherwise admits it doesn't know", () => {
    expect(guessLanguage("Tum Hi Ho", ["filmi"])).toBe("Hindi");
    expect(guessLanguage("Despacito", ["reggaeton"])).toBe("Spanish");
    expect(guessLanguage("Yellow", ["rock"])).toBeNull();
  });
});
