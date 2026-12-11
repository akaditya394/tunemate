import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * False while the server renders and while React hydrates, true afterwards. Use it for anything that
 * depends on the visitor's clock, time zone or language (the server runs in UTC with its own locale), so
 * the first render matches the server's HTML and the local version follows straight after, with no
 * hydration error.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
