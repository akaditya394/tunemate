import { PLATFORM_LABEL } from "@tunemate/core/format";

export function PlatformBadge({ platform }: { platform: string }) {
  return <span className="text-[15px] font-semibold text-ink-soft">{PLATFORM_LABEL[platform] ?? platform}</span>;
}
