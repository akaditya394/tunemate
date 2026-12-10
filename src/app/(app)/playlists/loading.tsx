import { SkeletonMasthead, SkeletonSleeves, SkeletonStatus } from "@/components/Skeletons";

export default function Loading() {
  return (
    <SkeletonStatus>
      <SkeletonMasthead />
      <div className="skeleton h-28" />
      <SkeletonSleeves />
    </SkeletonStatus>
  );
}
