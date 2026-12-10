import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AuthForm } from "./AuthForm";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <ThemeToggle className="absolute right-5 top-5" />
      <Link href="/" className="mb-8 self-center">
        <Logo className="text-xl" />
      </Link>
      <Suspense>
        <AuthForm />
      </Suspense>
      <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
        Your email is never shown to other members
      </p>
    </main>
  );
}
