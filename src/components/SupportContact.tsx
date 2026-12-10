import { SUPPORT_EMAIL } from "@/lib/legal";

/** The support address as a link, or the in-app route when no address is configured. */
export function SupportContact() {
  if (SUPPORT_EMAIL) return <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;
  return <>the Report option on any profile or chat</>;
}
