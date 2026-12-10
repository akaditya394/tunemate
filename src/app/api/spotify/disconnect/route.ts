import { redirectTo } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return redirectTo(request, "/login", 303);
  await createAdminClient().from("spotify_tokens").delete().eq("user_id", user.id);
  return redirectTo(request, "/profile", 303);
}
