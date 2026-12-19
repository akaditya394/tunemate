/**
 * The tuner dial: match scores laid out along a scale that slides under a fixed needle, best match first.
 * People sit apart in proportion to their scores, but never closer than `gap`, so a crowd of similar
 * scores stays tappable. Shared by the website and the app.
 */
export interface Dial {
  /** Where each person sits, in px from the first. */
  stops: number[];
  /** Length of the scale, first person to last. */
  width: number;
}

export const DIAL_GAP = 76;
const PX_PER_POINT = 9;
/** One dead stretch of dial never takes more than this to cross. */
const MAX_STEP = 170;

/** `scores` must be sorted best first. */
export function layoutDial(scores: readonly number[], gap = DIAL_GAP): Dial {
  const stops: number[] = [];
  scores.forEach((s, i) => {
    if (!i) return void stops.push(0);
    const step = Math.min(MAX_STEP, Math.max(gap, (scores[i - 1]! - s) * PX_PER_POINT));
    stops.push(stops[i - 1]! + step);
  });
  return { stops, width: stops.at(-1) ?? 0 };
}

/** The person closest to the needle. */
export function nearestStop(dial: Dial, x: number): number {
  let best = 0;
  dial.stops.forEach((s, i) => {
    if (Math.abs(s - x) < Math.abs(dial.stops[best]! - x)) best = i;
  });
  return best;
}

/** The score under the needle, sliding smoothly from one person's to the next. */
export function scoreAt(dial: Dial, scores: readonly number[], x: number): number {
  if (!scores.length) return 0;
  if (x <= 0) return scores[0]!;
  for (let i = 1; i < dial.stops.length; i++) {
    const a = dial.stops[i - 1]!;
    const b = dial.stops[i]!;
    if (x <= b) return scores[i - 1]! + ((scores[i]! - scores[i - 1]!) * (x - a)) / (b - a);
  }
  return scores.at(-1)!;
}

/** Signal strength, 1 on a person down to 0.3 halfway between two. */
export function signalAt(dial: Dial, x: number): number {
  const i = nearestStop(dial, x);
  const here = dial.stops[i] ?? 0;
  const neighbour = x < here ? dial.stops[i - 1] : dial.stops[i + 1];
  if (neighbour === undefined) return 1;
  const half = Math.abs(neighbour - here) / 2;
  const off = Math.min(1, Math.abs(x - here) / half);
  // Clear until a quarter of the way out, then it fades.
  return off <= 0.25 ? 1 : 1 - ((off - 0.25) / 0.75) * 0.7;
}
