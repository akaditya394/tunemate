import { SkeletonCards, SkeletonMasthead, SkeletonStatus } from "@/components/Skeletons";

/** Shown instantly while a page renders on the server, so navigation never feels frozen. */
export default function Loading() {
  return (
    <SkeletonStatus>
      <SkeletonMasthead art />
      <SkeletonCards />
    </SkeletonStatus>
  );
}
