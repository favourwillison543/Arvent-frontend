import { isIP } from "node:net";

import { NextResponse } from "next/server";

/**
 * A small limit for this app's own API routes, so one visitor cannot spend the
 * shared Pixabay allowance. It counts in memory, per running server: good
 * against a runaway script, not a replacement for a firewall rule on the host.
 * Everything that matters (accounts, payments, RSVPs) is limited by the API.
 */
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;

const counters = new Map<string, { count: number; resetAt: number }>();

/** `null` when the request may go on, otherwise the answer to send. */
export function limitVisitor(request: Request, name: string, perMinute: number, now = Date.now()) {
  // The same trusted header as `lib/http/visitor.ts`; a header the visitor could choose is never used.
  const source = process.env.VISITOR_IP_HEADER?.trim();
  const ip = source ? (request.headers.get(source)?.trim() ?? "") : "";
  const known = isIP(ip) !== 0;

  // Visitors we cannot tell apart share one, larger, allowance.
  const key = `${name}:${known ? ip : "unknown"}`;
  const limit = known ? perMinute : perMinute * 10;

  let counter = counters.get(key);
  if (!counter || counter.resetAt <= now) {
    if (counters.size >= MAX_KEYS) {
      for (const [old, value] of counters) if (value.resetAt <= now) counters.delete(old);
      if (counters.size >= MAX_KEYS) counters.clear();
    }
    counter = { count: 0, resetAt: now + WINDOW_MS };
    counters.set(key, counter);
  }

  counter.count += 1;
  if (counter.count <= limit) return null;

  return NextResponse.json(
    { error: "Too many searches, try again in a minute." },
    { status: 429, headers: { "Retry-After": String(Math.ceil((counter.resetAt - now) / 1000)) } },
  );
}
