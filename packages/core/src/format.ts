export function formatDuration(ms: number | null | undefined): string {
  if (!ms || ms < 0) return "";
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function formatTotalDuration(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} hr ${mins % 60} min`;
}

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** "just now", "5m ago", "3d ago", or "on Mar 5" for anything older than a week. */
export function ago(iso: string): string {
  const t = timeAgo(iso);
  if (t === "now") return "just now";
  return /^\d+[mhd]$/.test(t) ? `${t} ago` : `on ${t}`;
}

/** Riso ink pairs (background, text) for covers/avatars that have no image. */
const RISO_PAIRS: [string, string][] = [
  ["#e5432d", "#faf6ee"],
  ["#2b44c9", "#faf6ee"],
  ["#f5d547", "#1b1915"],
  ["#2f8f5b", "#faf6ee"],
  ["#f08fb0", "#1b1915"],
  ["#1b1915", "#f5d547"],
];

/** Deterministic riso color pair picked from a seed. */
export function risoFor(seed: string): { bg: string; fg: string } {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const [bg, fg] = RISO_PAIRS[h % RISO_PAIRS.length];
  return { bg, fg };
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((p) => p.match(/[\p{L}\p{N}]/u)?.[0])
      .filter((c): c is string => !!c)
      .slice(0, 2)
      .map((c) => c.toUpperCase())
      .join("") || "♪"
  );
}

export const PLATFORM_LABEL: Record<string, string> = {
  spotify: "Spotify",
  youtube: "YouTube",
  apple: "Apple Music",
  demo: "Demo",
  manual: "Song list",
};
