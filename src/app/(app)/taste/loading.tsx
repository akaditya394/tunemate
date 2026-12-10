import { SkeletonMasthead, SkeletonStatus } from "@/components/Skeletons";

export default function Loading() {
  return (
    <SkeletonStatus>
      <SkeletonMasthead art />
      <div className="sheet grid gap-6 p-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="skeleton h-64" />
        <div className="flex flex-col items-center gap-5">
          <div className="skeleton aspect-square w-56 rounded-full" />
          <div className="grid w-full grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-10" />
            ))}
          </div>
        </div>
      </div>
    </SkeletonStatus>
  );
}
