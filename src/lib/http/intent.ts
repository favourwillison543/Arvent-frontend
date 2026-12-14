/**
 * One key per thing a person means to do.
 *
 * Sent as `Idempotency-Key`: however many times the same request is sent (a
 * double click, a retry after the connection dropped), the API does it once and
 * answers the same thing again. Changing anything in the request is a new
 * intent, and so is doing it again after it worked.
 */
export function createIntent() {
  let last: { body: string; key: string } | null = null;

  return {
    key(body: unknown) {
      const text = JSON.stringify(body);
      if (last?.body !== text) last = { body: text, key: crypto.randomUUID() };
      return last.key;
    },
    done() {
      last = null;
    },
  };
}
