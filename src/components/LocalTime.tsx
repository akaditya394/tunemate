"use client";

import { useHydrated } from "@/lib/use-hydrated";

/** A timestamp in the visitor's own time zone and language. The server's render uses UTC, then it switches. */
export function LocalTime({ iso, options }: { iso: string; options: Intl.DateTimeFormatOptions }) {
  const hydrated = useHydrated();
  const d = new Date(iso);
  return <time dateTime={iso}>{hydrated ? d.toLocaleString(undefined, options) : d.toLocaleString("en-GB", { ...options, timeZone: "UTC" })}</time>;
}
