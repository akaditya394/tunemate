/** Public configuration, inlined at build time from EXPO_PUBLIC_* variables (see .env.example). */
function need(name: string, v: string | undefined): string {
  if (!v) throw new Error(`${name} is not set. Copy mobile/.env.example to mobile/.env.`);
  return v;
}

export const env = {
  supabaseUrl: need("EXPO_PUBLIC_SUPABASE_URL", process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: need("EXPO_PUBLIC_SUPABASE_ANON_KEY", process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  apiUrl: need("EXPO_PUBLIC_API_URL", process.env.EXPO_PUBLIC_API_URL).replace(/\/+$/, ""),
  googleAuth: process.env.EXPO_PUBLIC_GOOGLE_AUTH_ENABLED === "true",
};
