/**
 * What's playing, shared by every play button and the docked player. Songs play in YouTube's own visible
 * player (components/PlayerDock); nothing is downloaded and nothing plays without it on screen.
 */
export interface PlayerSong {
  id: string;
  title: string;
  artist: string;
  art: string | null;
}
export interface PlayerState {
  queue: PlayerSong[];
  index: number;
  playing: boolean;
}

const EMPTY: PlayerState = { queue: [], index: 0, playing: false };
let state = EMPTY;
const listeners = new Set<() => void>();
const set = (next: PlayerState) => {
  state = next;
  listeners.forEach((l) => l());
};

export const player = {
  get: () => state,
  empty: () => EMPTY,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  play: (queue: PlayerSong[], index = 0) => set({ queue, index: Math.max(0, index), playing: true }),
  step: (by: number) => {
    const index = state.index + by;
    if (index >= 0 && index < state.queue.length) set({ ...state, index, playing: true });
  },
  setPlaying: (playing: boolean) => state.playing !== playing && set({ ...state, playing }),
  close: () => set(EMPTY),
};

/** The YouTube video behind a song, from its link or its artwork. Null for songs from anywhere else. */
export function videoId(...urls: (string | null | undefined)[]): string | null {
  for (const u of urls) {
    const m = u?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|i\.ytimg\.com\/vi\/)([\w-]{11})(?![\w-])/);
    if (m) return m[1]!;
  }
  return null;
}
