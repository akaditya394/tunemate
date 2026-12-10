/** The signed-in session, kept in step with Supabase. `ready` is false until the stored session has been read. */
import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { supabase } from "@/lib/supabase";

interface AuthState {
  ready: boolean;
  session: Session | null;
}

export const useAuth = create<AuthState>(() => ({ ready: false, session: null }));

let started = false;
/** Call once at startup. Returns the unsubscribe function. */
export function startAuth(onSignedOut: () => void): () => void {
  if (started) return () => {};
  started = true;
  supabase.auth.getSession().then(({ data }) => useAuth.setState({ ready: true, session: data.session }));
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    useAuth.setState({ ready: true, session });
    if (event === "SIGNED_OUT") onSignedOut();
  });
  return () => {
    started = false;
    data.subscription.unsubscribe();
  };
}
