/** Small fetch helpers shared by providers: timeouts, JSON, 429 back-off, bounded concurrency. */

export async function fetchJson(
  url: string,
  init: RequestInit = {},
  { retries = 2, timeoutMs = 15000 }: { retries?: number; timeoutMs?: number } = {},
  // Raw JSON from third-party APIs: each provider describes the fields it reads where it reads them.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ status: number; body: any }> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (res.status === 429 && attempt < retries) {
      const wait = Math.min(Number(res.headers.get("retry-after") ?? "1"), 10);
      await sleep(Math.max(wait, 1) * 1000);
      continue;
    }
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, body };
  }
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export function yearFromDate(date: string | null | undefined): number | null {
  if (!date) return null;
  const m = /^(\d{4})/.exec(date);
  return m ? Number(m[1]) : null;
}
