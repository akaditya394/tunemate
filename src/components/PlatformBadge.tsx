import { PLATFORM_LABEL } from "@tunemate/core/format";

const COLORS: Record<string, string> = {
  spotify: "border-riso-green text-riso-green",
  youtube: "border-riso-red text-riso-red",
  apple: "border-riso-pink text-[#c2457a]",
  demo: "border-ink-muted text-ink-muted",
};

export function PlatformBadge({ platform }: { platform: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-[2px] border-[1.5px] px-1.5 py-px font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${COLORS[platform] ?? "border-ink text-ink"}`}
    >
      {PLATFORM_LABEL[platform] ?? platform}
    </span>
  );
}
