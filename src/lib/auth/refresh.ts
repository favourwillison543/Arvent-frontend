import axios from "axios";

import { endpoints } from "@/lib/api/endpoints";
import { API_SAME_ORIGIN } from "@/lib/config/api";
import { COOKIE_TRANSPORT } from "@/lib/http/transport";

/**
 * One refresh, shared by every request that needs it.
 *
 * The access cookie lives for 45 minutes (`JWT_EXPIRES_IN`), so an organiser
 * who leaves a tab open will have three hooks, a poll, and a mutation all get
 * `401 UNAUTHENTICATED` within the same second. Refreshing per failure would
 * race four rotations of the same refresh token against each other — the API
 * rate-limits `/auth/refresh` per session — and the losers would rotate the
 * winner's token out from under it and sign the organiser out.
 *
 * So: whoever gets there first starts the request; everyone else awaits that
 * same promise. It resolves to a `RefreshResult` and never rejects — callers only
 * need to know whether a retry is worth attempting, or whether nobody answered.
 *
 * Deliberately *not* built on `http`: `http` calls this, and the retry must not
 * recurse back into the 401 handler.
 */
/** `unreachable`: no verdict, so the caller must not say the session ended. */
export type RefreshResult = "renewed" | "refused" | "unreachable";

let inFlight: Promise<RefreshResult> | null = null;

const REFRESH_TIMEOUT_MS = 8000;

async function attemptRefresh(): Promise<RefreshResult> {
  try {
    // An empty body on purpose: in cookie mode the refresh token *is* the
    // cookie, and the header is what tells the API to read it from there.
    //
    // Addressed as `/auth/refresh`, not `/backend/auth/refresh`: the browser
    // only sends a cookie on a path that starts with the cookie's own `Path`,
    // and this one is `Path=/auth`. Under the `/backend` prefix the browser
    // would send no refresh cookie at all and every renewal would be a 401 —
    // the session would simply end with the access cookie, mid-edit.
    await axios.post(
      endpoints.auth.refresh,
      undefined,
      {
        baseURL: API_SAME_ORIGIN,
        withCredentials: true,
        timeout: REFRESH_TIMEOUT_MS,
        headers: { Accept: "application/json", ...COOKIE_TRANSPORT },
      },
    );

    return "renewed";
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status ?? 0;

    // The same rule as the proxy's `renewSession`: only the API can end a session.
    return status === 0 || status === 429 || status >= 500 ? "unreachable" : "refused";
  }
}

/**
 * One tab at a time. A refresh token works once, so two tabs spending the same
 * one left the second refused, and asking for a log in on a session that was
 * fine. The tab that waits sends the cookie the first one was just given.
 */
async function takeTurns(): Promise<RefreshResult> {
  // Missing on plain http and in old browsers: each tab then renews on its own, as before.
  return navigator.locks
    ? navigator.locks.request("arvent-refresh", attemptRefresh)
    : attemptRefresh();
}

/** `renewed` when a new access cookie was minted, so the request can be retried. */
export function refreshSession(): Promise<RefreshResult> {
  // The cookies this works with exist only in the browser. On the server the
  // proxy has its own path (`lib/auth/session.ts`).
  if (typeof window === "undefined") return Promise.resolve("refused");

  inFlight ??= takeTurns().finally(() => {
    inFlight = null;
  });

  return inFlight;
}
