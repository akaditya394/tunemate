import { Suspense } from "react";
import { getFrontSongs } from "@/server/services/frontpage";
import { AuthForm } from "./AuthForm";

export const revalidate = 3600;

export default async function LoginPage() {
  const art = (await getFrontSongs()).slice(0, 9).map((s) => s.art);
  return (
    <Suspense>
      <AuthForm art={art} />
    </Suspense>
  );
}
