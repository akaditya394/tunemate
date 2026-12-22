import Link from "next/link";
import { Splice } from "./Light";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/** Sign-in, sign-up and password pages: the form, over a splice of two covers people here share. */
export function AuthStage({ lines, intro, art = [], children }: { lines: string[]; intro: string; art?: string[]; children: React.ReactNode }) {
  return (
    <main className="stock !bg-paper flex min-h-dvh flex-col px-4 md:px-8">
      <Splice art={art} />
      <div className="flex -mx-4 h-[var(--bar)] items-center justify-between border-b-2 border-accent bg-paper px-4 md:-mx-8 md:px-8">
        <Link href="/" aria-label="TuneMate home">
          <Logo />
        </Link>
        <ThemeToggle />
      </div>
      <div className="mx-auto grid w-full max-w-[1080px] flex-1 content-center items-center gap-x-20 gap-y-8 py-10 lg:grid-cols-[minmax(0,1fr)_430px]">
        <div>
          <h1 className="display text-[38px] sm:text-[60px] lg:text-[72px] !leading-[1.13]">
            <span className="cut">{lines.join(" ")}</span>
          </h1>
          <p className="mt-5 w-fit max-w-[40ch] bg-paper px-3 py-2 text-[18px] leading-snug sm:text-[20px]">{intro}</p>
        </div>
        <div className="w-full max-w-[430px] border-2 border-accent bg-paper p-5 sm:p-7">{children}</div>
      </div>
    </main>
  );
}
