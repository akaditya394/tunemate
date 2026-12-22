import Link from "next/link";
import { Light } from "./Light";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/** Sign-in, sign-up and password pages: the form, in the light of a couple of covers people here share. */
export function AuthStage({ lines, intro, art = [], children }: { lines: string[]; intro: string; art?: string[]; children: React.ReactNode }) {
  return (
    <main data-room="people" className="stock !rounded-none flex min-h-dvh flex-col px-4 md:px-8">
      <Light left={art[0]} right={art[1]} />
      <div className="flex h-[var(--bar)] items-center justify-between">
        <Link href="/" aria-label="TuneMate home">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>
      <div className="mx-auto grid w-full max-w-[1080px] flex-1 content-center items-center gap-x-20 gap-y-8 py-10 lg:grid-cols-[minmax(0,1fr)_430px]">
        <div>
          <h1 className="display text-[38px] sm:text-[60px]">{lines.join(" ")}</h1>
          <p className="mt-4 max-w-[40ch] text-[18px] leading-snug text-ink-soft sm:text-[20px]">{intro}</p>
        </div>
        <div className="w-full max-w-[430px] rounded-card bg-paper/80 p-5 sm:p-7">{children}</div>
      </div>
    </main>
  );
}
