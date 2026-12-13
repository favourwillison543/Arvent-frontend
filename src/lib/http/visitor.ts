import { createHmac } from "node:crypto";
import { isIP } from "node:net";

/**
 * Tells the API whose request this is.
 *
 * Every call reaches the API from this app's server, so without help the API
 * sees one address for everybody and their rate limits become one shared limit.
 * The address is signed, because anyone can send the API a header:
 *
 *   X-Arvent-Visitor: v1,<unix seconds>,<ip>,<base64url HMAC-SHA256>
 *
 * The API's half is `common/http/visitor-ip.ts`; both repositories test the
 * same sample line. Server-only: the secret must never be `NEXT_PUBLIC_*`.
 */
export const VISITOR_HEADER = "x-arvent-visitor";

export function signVisitor(ip: string, secret: string, nowMs = Date.now()) {
  const payload = `v1,${Math.floor(nowMs / 1000)},${ip}`;

  return `${payload},${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}

/**
 * The signed header for this request, or `null` when it cannot be vouched for.
 *
 * `VISITOR_IP_HEADER` names the header the hosting platform overwrites with the
 * visitor's address. On Vercel that is `x-forwarded-for`, as long as no other
 * proxy sits in front of Vercel. There is no default: on a host that does not
 * overwrite it, the visitor would be choosing the address.
 */
export function visitorSignature(incoming: Headers): string | null {
  const secret = process.env.FRONTEND_PROXY_SECRET?.trim();
  const source = process.env.VISITOR_IP_HEADER?.trim();

  if (!secret || !source) return null;

  // A list means another proxy added to it, and then it is unclear who to believe.
  const ip = incoming.get(source)?.trim() ?? "";

  return isIP(ip) ? signVisitor(ip, secret) : null;
}

/** The request's headers for the API: ours is always replaced, never passed on. */
export function withVisitor(incoming: Headers): Headers {
  const headers = new Headers(incoming);
  const signed = visitorSignature(incoming);

  headers.delete(VISITOR_HEADER);
  if (signed) headers.set(VISITOR_HEADER, signed);

  return headers;
}
