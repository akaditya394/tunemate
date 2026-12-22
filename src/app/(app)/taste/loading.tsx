import { SkeletonMasthead, SkeletonStatus } from "@/components/Skeletons";

export default function Loading() {
  return (
    <SkeletonStatus>
      <SkeletonMasthead />
      <div className="skeleton h-40" />
      <div className="grid gap-6 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28" />
        ))}
      </div>
    </SkeletonStatus>
  );
}
