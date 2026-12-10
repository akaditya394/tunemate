import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "./NewPasswordForm";

export const metadata: Metadata = { title: "Set a new password · TuneMate", robots: { index: false } };

/** Where the reset email lands (via /auth/callback, which signs the member in), and where members change their password. */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <ThemeToggle className="absolute right-5 top-5" />
      <Link href="/" className="mb-8 self-center">
        <Logo className="text-xl" />
      </Link>
      <div className="sheet p-6">
        <h1 className="headline text-[40px]">New password</h1>
        {user ? (
          <NewPasswordForm />
        ) : (
          <>
            <p className="mt-2 font-serif text-[17px] italic text-ink-soft">This reset link has expired or was already used.</p>
            <Link href="/login?mode=reset" className="btn-primary mt-6 w-full py-3 text-[13px]">
              Send a new link →
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
