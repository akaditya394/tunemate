import { PLATFORM_LABEL } from "@tunemate/core/format";

export function PlatformBadge({ platform }: { platform: string }) {
  return <span className="inline-flex items-center rounded-full bg-ink/10 px-2.5 py-0.5 text-[13px] font-semibold text-ink-soft">{PLATFORM_LABEL[platform] ?? platform}</span>;
}
