import Link from "next/link";
import { Wall } from "@/components/Wall";

export default function NotFound() {
  return (
    <main className="stock top flex !min-h-dvh flex-col justify-center px-4 pb-12 md:px-10">
      <Wall seed="missing" />
      <h1 className="display text-[clamp(48px,7.2vw,93px)]">
        Nothing here
      </h1>
      <p className="mt-5 max-w-[40ch] text-[20px] leading-snug">This page doesn&apos;t exist, or it isn&apos;t yours to see.</p>
      <Link href="/matches" className="btn-primary mt-7 self-start">
        Back to your people
      </Link>
    </main>
  );
}
