import { describe, expect, it } from "vitest";
import { hubTiles, type CommunityHub } from "./community";

const empty: CommunityHub = {
  weekly: null,
  mixtapes: { total: 0, unseen: 0 },
  songOfDay: { sharedToday: false, songs: [] },
  challenge: null,
  latestTake: null,
  takeCount: 0,
  binCount: 0,
  corpseTurns: 0,
  openReports: null,
};

describe("hubTiles", () => {
  it("invites people in when a corner is quiet", () => {
    const t = Object.fromEntries(hubTiles(empty).map((x) => [x.id, x]));
    expect(t.weekly.title).toBe("The first issue is coming");
    expect(t.today.title).toBe("Your slot is open");
    expect(t.corpse.badge).toBeNull();
    expect(t.takes.quote).toBe(false);
  });

  it("counts what's waiting, with plurals and badges", () => {
    const hub: CommunityHub = {
      ...empty,
      weekly: { issue_no: 7, week_start: "2026-12-07" },
      mixtapes: { total: 3, unseen: 2 },
      songOfDay: { sharedToday: true, songs: Array.from({ length: 6 }, (_, i) => ({ id: String(i), title: "t", artist: "a", art_url: null })) },
      challenge: { id: "c", title: "Five for the road", ends_at: "2026-12-14T00:00:00Z", entries: 4 },
      latestTake: { id: "k", body: "Vinyl is overrated", votes: 9 },
      takeCount: 12,
      corpseTurns: 1,
    };
    const t = Object.fromEntries(hubTiles(hub, () => "Monday").map((x) => [x.id, x]));
    expect(t.weekly.title).toBe("Issue 7 is out");
    expect(t.mixtapes.note).toBe("3 mixtapes in your mailbox, 2 unopened.");
    expect(t.mixtapes.badge).toBe("2 new");
    expect(t.today.note).toBe("6+ shared today");
    expect(t.challenge.note).toBe("4 entries so far. Closes Monday");
    expect(t.takes).toMatchObject({ title: "“Vinyl is overrated”", quote: true, note: "9 votes on this one, 12 takes in all" });
    expect(t.corpse).toMatchObject({ title: "It's your turn", note: "1 chain is waiting on your song.", badge: "your move" });
  });
});
