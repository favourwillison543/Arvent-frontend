/**
 * Who is asking? Two surfaces need that answer *before* they render: the proxy
 * (which guards `/settings` and `/events`) and the public invitation,
 * which keeps the organizer's workspace rail for the host who opened it.
 * `/home` asks for itself instead: a guest is allowed to see what the workspace
 * is before signing in.
 *
 * The backend keeps the JWT in an HttpOnly `arvent_at` cookie, so the only
 * truthful answer comes from the API itself — the frontend can't read the
 * cookie's payload, and presence alone doesn't mean it is still valid.
 *
 * The access cookie lives 15 minutes while the refresh cookie lives 30 days, so
 * a missing or rejected access cookie is usually *not* "signed out": it is "the
 * browser arrived after lunch". The refresh cookie is scoped to `/auth` and is
 * never sent with a page, so the proxy bounces such a navigation through
 * `RESUME_PATH`, where the browser does send it and `renewSession` can spend it.
 */

import { endpoints } from "@/lib/api/endpoints";
import { serverApiUrl } from "@/lib/config/api";
import { COOKIE_TRANSPORT } from "@/lib/http/transport";
import { VISITOR_HEADER, visitorSignature } from "@/lib/http/visitor";
import { SITE_URL } from "@/lib/site";

/** Must match `COOKIE` in the API's `common/auth/cookies.ts`. */
export const SESSION_COOKIE = "arvent_at";
export const REFRESH_COOKIE = "arvent_rt";
/** Always `1`, not a credential: this browser has a session worth renewing. */
export const SESSION_HINT_COOKIE = "arvent_si";

/** Under `/auth` on purpose: the only place the browser sends the refresh cookie. */
export const RESUME_PATH = "/auth/resume";

export type SessionVerdict = "authenticated" | "unauthenticated" | "unreachable";

export type SessionCheck = { verdict: SessionVerdict };

export type SessionRenewal = {
  verdict: SessionVerdict;
  /** Raw `Set-Cookie` lines from the API; the proxy forwards them untouched. */
  setCookies: string[];
};

/**
 * A dropped connection or a gateway blip must not cost the organizer the page,
 * so the check gets one more try. Both attempts stay short: a hanging
 * `/auth/me` would hold the whole navigation.
 */
const ATTEMPTS = 2;
const ATTEMPT_TIMEOUT_MS = 4000;
const REFRESH_TIMEOUT_MS = 5000;

/** `Headers.getSetCookie()` where the runtime has it; one header otherwise. */
function setCookieHeaders(response: Response): string[] {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };

  return typeof headers.getSetCookie === "function"
    ? headers.getSetCookie()
    : [headers.get("set-cookie")].filter((value): value is string => Boolean(value));
}

/**
 * Renewals in progress, by refresh token. A refresh token works once, so two
 * tabs restored together must share one rotation: the second would otherwise be
 * refused and shown a log in for a session that is fine.
 */
const renewing = new Map<string, Promise<SessionRenewal>>();

/**
 * Spends the refresh cookie on a new pair.
 *
 * The API's `Set-Cookie` lines are handed back raw. Rebuilding them would drop
 * attributes such as `Partitioned`, and the browser would then keep the old
 * refresh cookie *beside* the new one — and replaying an old one ends the
 * session as stolen.
 */
export function renewSession(
  refreshToken: string | undefined,
  from?: Headers,
): Promise<SessionRenewal> {
  if (!refreshToken) {
    return Promise.resolve({ verdict: "unauthenticated", setCookies: [] });
  }

  let renewal = renewing.get(refreshToken);

  if (!renewal) {
    renewal = requestRenewal(refreshToken, from).finally(() =>
      renewing.delete(refreshToken),
    );
    renewing.set(refreshToken, renewal);
  }

  return renewal;
}

async function requestRenewal(
  refreshToken: string,
  from?: Headers,
): Promise<SessionRenewal> {
  const refreshEndpoint = serverApiUrl(endpoints.auth.refresh);
  const userAgent = from?.get("user-agent");
  const visitor = from && visitorSignature(from);

  if (!refreshEndpoint) {
    console.error("API_URL is not configured.");
    return { verdict: "unreachable", setCookies: [] };
  }

  try {
    const response = await fetch(refreshEndpoint, {
      method: "POST",
      headers: {
        cookie: `${REFRESH_COOKIE}=${refreshToken}`,
        accept: "application/json",
        ...COOKIE_TRANSPORT,
        // The API refuses a write it cannot place (403 `CSRF_REJECTED`), and
        // this app is the honest answer to where it came from.
        origin: SITE_URL,
        // The API records device and address on the session; keep them the person's.
        ...(userAgent ? { "user-agent": userAgent } : {}),
        ...(visitor ? { [VISITOR_HEADER]: visitor } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });

    if (response.status >= 500 || response.status === 429) {
      return { verdict: "unreachable", setCookies: [] };
    }

    return {
      verdict: response.ok ? "authenticated" : "unauthenticated",
      setCookies: setCookieHeaders(response),
    };
  } catch (error) {
    // A failed request is not a failed session, so nothing is cleared.
    console.error("Session refresh failed:", error);
    return { verdict: "unreachable", setCookies: [] };
  }
}

/**
 * Returns `unreachable` only when no answer could be read at all, which is the
 * one case where a caller must not claim the session ended.
 */
export async function verifySession(
  cookieHeader: string | null | undefined,
  from?: Headers,
): Promise<SessionCheck> {
  const meEndpoint = serverApiUrl(endpoints.auth.currentUser);
  const visitor = from && visitorSignature(from);

  // Without auth configuration there is nothing to verify against.
  if (!meEndpoint) {
    console.error("API_URL is not configured.");
    return { verdict: "unauthenticated" };
  }

  if (!cookieHeader) return { verdict: "unauthenticated" };

  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    let response: Response;

    try {
      response = await fetch(meEndpoint, {
        method: "GET",
        headers: {
          cookie: cookieHeader,
          accept: "application/json",
          ...(visitor ? { [VISITOR_HEADER]: visitor } : {}),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
    } catch (error) {
      console.error(`Session check failed (attempt ${attempt}):`, error);
      continue;
    }

    if (response.ok) return { verdict: "authenticated" };

    // A server-side fault may be a blip, so the loop retries it. Any other
    // rejection is the backend's verdict on the cookie, not a fault.
    if (response.status < 500 && response.status !== 429) {
      return { verdict: "unauthenticated" };
    }
  }

  return { verdict: "unreachable" };
}
