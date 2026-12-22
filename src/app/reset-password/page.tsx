import type { Metadata } from "next";
import Link from "next/link";
import { AuthStage } from "@/components/AuthStage";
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
    <AuthStage lines={["New", "password"]} intro={user ? "Pick one you don't use anywhere else." : "This reset link has expired or was already used."}>
      {user ? (
        <NewPasswordForm />
      ) : (
        <Link href="/login?mode=reset" className="btn-primary min-h-[56px] w-full text-[18px]">
          Send a new link
        </Link>
      )}
    </AuthStage>
  );
}
