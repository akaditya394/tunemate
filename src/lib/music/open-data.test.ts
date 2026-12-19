import { describe, expect, it } from "vitest";
import { cleanGenre, pickRecording, type Recording } from "./open-data";

const rec = (id: string, title: string, date: string | undefined, ...artists: string[]): Recording => ({
  id,
  title,
  "first-release-date": date,
  "artist-credit": artists.map((name) => ({ name, artist: { id: `id-${name}`, name } })),
});

describe("pickRecording", () => {
  it("needs both the title and the artist to match", () => {
    expect(pickRecording({ title: "Yellow", artist: "Coldplay" }, [rec("1", "Yellow", "2001", "A Tribute Band"), rec("2", "Yellow Sky", "2001", "Coldplay")])).toBeNull();
  });
  it("prefers the plain version, ignores case, and takes the earliest year", () => {
    const d = pickRecording({ title: "yellow", artist: "coldplay" }, [rec("1", "Yellow (Live)", "2003-11-04", "Coldplay"), rec("2", "Yellow", "2000-06-26", "Coldplay"), rec("3", "Yellow", undefined, "Coldplay")]);
    expect(d).toMatchObject({ recordingId: "2", year: 2000 });
  });
  it("puts the artist they typed first on a shared credit", () => {
    const d = pickRecording({ title: "Kun Faya Kun", artist: "A. R. Rahman" }, [rec("1", "Kun Faya Kun", "2011", "Mohit Chauhan", "A. R. Rahman")]);
    expect(d?.artists.map((a) => a.name)).toEqual(["A. R. Rahman", "Mohit Chauhan"]);
  });
});

it("cleanGenre uses TuneMate's wording", () => {
  expect(["Indian film music", "hip-hop", "indie rock"].map(cleanGenre)).toEqual(["indian film", "hip hop", "indie rock"]);
});
