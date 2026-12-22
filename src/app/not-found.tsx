import Link from "next/link";

export default function NotFound() {
  return (
    <main data-room="discover" className="stock !rounded-none flex min-h-dvh flex-col justify-center px-4 py-12 md:px-10">
      <h1 className="display text-[clamp(33px,4.9vw,64px)]">
        Nothing here
      </h1>
      <p className="mt-5 max-w-[40ch] text-[20px] leading-snug">This page doesn&apos;t exist, or it isn&apos;t yours to see.</p>
      <Link href="/matches" className="btn-primary mt-7 self-start">
        Back to your people
      </Link>
    </main>
  );
}
