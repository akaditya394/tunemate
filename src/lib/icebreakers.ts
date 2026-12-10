/**
 * Musical Icebreakers: conversation starters built only from two members' real taste
 * profiles (shared artists, shared songs, overlapping and differing genres, eras and
 * languages). Deterministic templates: no AI service, no invented facts.
 *
 * Every question is written in the first person, so it can be sent into the chat as is.
 */
import type { TasteProfile } from "@/lib/taste/profile";

export type IcebreakerKind = "shared" | "different" | "open";

export interface Icebreaker {
  /** Stable id of the template + the fact it uses, for "don't repeat recently shown". */
  key: string;
  kind: IcebreakerKind;
  /** Short label shown above the question: "Shared artist", "Where you differ". */
  tag: string;
  text: string;
}

/** A genre family counts as "yours" from this share of your songs, and "barely theirs" below the second. */
const STRONG_SHARE = 0.12;
const WEAK_SHARE = 0.03;

const quote = (s: string) => `“${s}”`;

export function buildIcebreakers(me: TasteProfile | null, them: TasteProfile | null): Icebreaker[] {
  const out: Icebreaker[] = [];
  if (me && them) {
    // --- Shared artists, the ones both of you have most of first.
    const shared = Object.keys(me.artists)
      .filter((k) => them.artists[k])
      .map((k) => ({ key: k, name: them.artists[k].name, weight: Math.min(me.artists[k].count, them.artists[k].count) }))
      .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name))
      .slice(0, 4);
    shared.forEach((a, i) => {
      out.push({
        key: `artist-start:${a.key}`,
        kind: "shared",
        tag: "Shared artist",
        text: `We both love ${a.name}. Which album would you hand to someone hearing them for the first time?`,
      });
      if (i < 2) {
        out.push({
          key: `artist-deep:${a.key}`,
          kind: "shared",
          tag: "Shared artist",
          text: `${a.name} is all over both our playlists. What's your favourite deep cut of theirs?`,
        });
      }
    });

    // --- Shared songs.
    const sharedTracks = Object.keys(me.tracks).filter((k) => them.tracks[k]);
    if (sharedTracks.length >= 2) {
      out.push({
        key: `tracks-count:${sharedTracks.length}`,
        kind: "shared",
        tag: "Shared songs",
        text: `We have ${sharedTracks.length} songs in common. Which one of them means the most to you?`,
      });
    }
    sharedTracks.slice(0, 2).forEach((k) => {
      const t = them.tracks[k];
      out.push({
        key: `track-story:${k}`,
        kind: "shared",
        tag: "Shared song",
        text: `We both have ${quote(t.name)} by ${t.artist}. What's the story behind it for you?`,
      });
    });

    // --- Genre families: overlap and difference.
    const fam = (p: TasteProfile) => new Map(p.topFamilies.map((f) => [f.name, f.share]));
    const mine = fam(me);
    const theirs = fam(them);
    const overlap = [...mine.keys()].filter((g) => (mine.get(g) ?? 0) >= WEAK_SHARE && (theirs.get(g) ?? 0) >= WEAK_SHARE);
    overlap.slice(0, 2).forEach((g) => {
      out.push({
        key: `genre-gateway:${g}`,
        kind: "shared",
        tag: "Shared genre",
        text: `Our tastes overlap on ${g}. What's the song that got you into it?`,
      });
    });
    const theirOnly = [...theirs.entries()].filter(([g, s]) => s >= STRONG_SHARE && (mine.get(g) ?? 0) < WEAK_SHARE).map(([g]) => g);
    const myOnly = [...mine.entries()].filter(([g, s]) => s >= STRONG_SHARE && (theirs.get(g) ?? 0) < WEAK_SHARE).map(([g]) => g);
    theirOnly.slice(0, 2).forEach((g) => {
      out.push({
        key: `genre-theirs:${g}`,
        kind: "different",
        tag: "Where you differ",
        text: `You listen to a lot more ${g} than I do. Where should I start?`,
      });
    });
    myOnly.slice(0, 1).forEach((g) => {
      out.push({
        key: `genre-mine:${g}`,
        kind: "different",
        tag: "Where you differ",
        text: `${g[0].toUpperCase()}${g.slice(1)} is a big part of my playlists and barely shows up in yours. Have you ever given it a proper go?`,
      });
    });
    if (overlap.length && (theirOnly.length || myOnly.length)) {
      out.push({
        key: `genre-bridge:${overlap[0]}`,
        kind: "different",
        tag: "Where you differ",
        text: `We meet on ${overlap[0]} but go different ways after that. What's an artist you think I should discover?`,
      });
    }

    // --- Their favourite artists that I don't have.
    them.topArtists
      .filter((a) => !me.artists[a.key])
      .slice(0, 2)
      .forEach((a) => {
        out.push({
          key: `their-artist:${a.key}`,
          kind: "different",
          tag: "Their favourite",
          text: `${a.name} is all over your playlists and nowhere in mine. Which song should I play first?`,
        });
      });

    // --- Eras.
    const myDecade = me.decadeSpread[0];
    const theirDecade = them.decadeSpread[0];
    if (myDecade && theirDecade) {
      if (myDecade.decade === theirDecade.decade) {
        out.push({
          key: `decade-same:${myDecade.decade}`,
          kind: "shared",
          tag: "Same era",
          text: `We both lean ${myDecade.decade}. Best year for music in that decade, go.`,
        });
      } else {
        out.push({
          key: `decade-diff:${theirDecade.decade}:${myDecade.decade}`,
          kind: "different",
          tag: "Different eras",
          text: `Your playlists live in the ${theirDecade.decade}, mine are more ${myDecade.decade}. What's the best thing about your decade?`,
        });
      }
    }

    // --- Languages they listen to that I don't.
    const myLangs = new Set(me.languageSpread.filter((l) => l.share >= WEAK_SHARE).map((l) => l.language));
    them.languageSpread
      .filter((l) => l.share >= STRONG_SHARE && !myLangs.has(l.language) && l.language.toLowerCase() !== "english")
      .slice(0, 1)
      .forEach((l) => {
        out.push({
          key: `language:${l.language.toLowerCase()}`,
          kind: "different",
          tag: "New language",
          text: `You've got a lot of ${l.language} songs. Any you'd recommend to a newcomer?`,
        });
      });
  }

  // --- Always available, true of anyone.
  out.push(
    { key: "open:keep-one", kind: "open", tag: "Open question", text: "If you could only keep one song from your playlists, which would it be?" },
    { key: "open:never-skip", kind: "open", tag: "Open question", text: "What's a song you never skip, no matter what?" },
    { key: "open:first-concert", kind: "open", tag: "Open question", text: "What was the first concert you went to, and would you admit it?" },
  );
  return out;
}

/** Small seeded generator so picks are reproducible in tests. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * Picks `n` starters, avoiding keys shown recently, mixing a shared-taste question and a
 * difference question when both exist. Falls back to recently shown ones only when the
 * fresh pool runs dry.
 */
export function pickIcebreakers(all: Icebreaker[], recent: Set<string>, n = 3, seed = Date.now()): Icebreaker[] {
  const rand = rng(seed);
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [rand(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const fresh = shuffle(all.filter((q) => !recent.has(q.key)));
  const stale = shuffle(all.filter((q) => recent.has(q.key)));
  const pool = [...fresh, ...stale];
  const picked: Icebreaker[] = [];
  const take = (pred: (q: Icebreaker) => boolean) => {
    const q = pool.find((x) => pred(x) && !picked.includes(x));
    if (q) picked.push(q);
  };
  // Fresh tailored questions first, open questions only when the tailored ones run out.
  take((q) => q.kind === "shared" && !recent.has(q.key));
  take((q) => q.kind === "different" && !recent.has(q.key));
  for (const q of pool) {
    if (picked.length >= n) break;
    if (!picked.includes(q) && (q.kind !== "open" || pool.filter((x) => x.kind !== "open" && !picked.includes(x) && !recent.has(x.key)).length === 0)) picked.push(q);
  }
  for (const q of pool) {
    if (picked.length >= n) break;
    if (!picked.includes(q)) picked.push(q);
  }
  return picked.slice(0, n);
}
