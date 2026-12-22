import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { Wall } from "./Wall";

/** Sign-in, sign-up and password pages: the form, over a wall of pattern and covers people here share. */
export function AuthStage({ lines, intro, art = [], children }: { lines: string[]; intro: string; art?: string[]; children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col px-4 md:px-8">
      <Wall art={art} seed="door" wide />
      <div className="flex -mx-4 h-[var(--bar)] items-center justify-between border-b border-ink bg-paper px-4 md:-mx-8 md:px-8">
        <Link href="/" aria-label="TuneMate home">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>
      <div className="mx-auto grid w-full max-w-[1080px] flex-1 content-center gap-0 py-10 max-lg:max-w-[560px] lg:grid-cols-[minmax(0,1fr)_430px]">
        <div className="stock flex flex-col justify-end p-6 sm:p-9">
          <h1 className="display text-[56px] sm:text-[88px] lg:text-[104px]">{lines.join(" ")}</h1>
          <p className="mt-4 max-w-[40ch] text-[18px] font-medium leading-snug sm:text-[20px]">{intro}</p>
        </div>
        <div className="w-full bg-paper p-5 sm:p-7">{children}</div>
      </div>
    </main>
  );
}
