import { SkeletonCards, SkeletonMasthead, SkeletonStatus } from "@/components/Skeletons";

export default function Loading() {
  return (
    <SkeletonStatus>
      <SkeletonMasthead />
      <div className="flex gap-1 border-b-[1.5px] border-ink pt-2">
        {[24, 36, 28, 40, 32].map((w, i) => (
          <div key={i} className="skeleton h-9 rounded-b-none" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <SkeletonCards count={6} art cols="sm:grid-cols-2" />
    </SkeletonStatus>
  );
}
