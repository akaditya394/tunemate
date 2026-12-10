/** Shared facts for the Privacy Policy, Terms and Community Guidelines. */

/** Where members write for help, privacy requests and abuse. Set NEXT_PUBLIC_SUPPORT_EMAIL in every environment. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;

/** Shown at the top of each page. Change it whenever the wording changes. */
export const LEGAL_UPDATED = "11 December 2026";

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/guidelines", label: "Guidelines" },
] as const;
