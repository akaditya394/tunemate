const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** Ids are interpolated into PostgREST filters, so they must be validated first. */
export function assertUuid(v: unknown): string {
  if (!isUuid(v)) throw new Error("Invalid id");
  return v;
}
