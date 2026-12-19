import { describe, expect, it } from "vitest";
import { DIAL_GAP, layoutDial, nearestStop, scoreAt, signalAt } from "./dial";

const scores = [92, 81, 80, 80, 20];
const dial = layoutDial(scores);

describe("tuner dial", () => {
  it("keeps people in order and never closer than the gap, even with equal scores", () => {
    expect(dial.stops[0]).toBe(0);
    for (let i = 1; i < scores.length; i++) expect(dial.stops[i]! - dial.stops[i - 1]!).toBeGreaterThanOrEqual(DIAL_GAP);
    expect(dial.stops[1]).toBe(99); // 11 points apart sits further out than 1 point apart
    expect(dial.width).toBe(dial.stops.at(-1));
  });

  it("reads each person's exact score at their stop and slides between them", () => {
    scores.forEach((s, i) => expect(scoreAt(dial, scores, dial.stops[i]!)).toBe(s));
    expect(scoreAt(dial, scores, 49.5)).toBeCloseTo(86.5);
    expect(scoreAt(dial, scores, -40)).toBe(92);
    expect(scoreAt(dial, scores, 99_999)).toBe(20);
  });

  it("locks to the nearest person and fades between stations", () => {
    expect(nearestStop(dial, 40)).toBe(0);
    expect(nearestStop(dial, 60)).toBe(1);
    expect(signalAt(dial, 0)).toBe(1);
    expect(signalAt(dial, -50)).toBe(1);
    expect(signalAt(dial, 49.4)).toBeCloseTo(0.3, 1);
  });

  it("copes with nobody and with one person", () => {
    expect(layoutDial([])).toEqual({ stops: [], width: 0 });
    expect(scoreAt(layoutDial([]), [], 0)).toBe(0);
    expect(signalAt(layoutDial([70]), 10)).toBe(1);
  });
});
