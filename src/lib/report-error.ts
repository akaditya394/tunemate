/** Browser side: send a crash to /api/v1/errors. Fire and forget; never throws. */
export function reportError(error: Error & { digest?: string }, where: string) {
  try {
    void fetch("/api/v1/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        platform: "web",
        // In production Next hides server error messages; the digest matches the server log line.
        message: error.digest ? `${error.message} (digest ${error.digest})` : error.message,
        stack: error.stack,
        where,
      }),
    }).catch(() => {});
  } catch {
    // ignore
  }
}
