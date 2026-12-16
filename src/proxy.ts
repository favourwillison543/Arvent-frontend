
import { NextResponse, type NextRequest } from "next/server";

import {
  REFRESH_COOKIE,
  renewSession,
  RESUME_PATH,
  SESSION_COOKIE,
  SESSION_HINT_COOKIE,
  verifySession,
} from "@/lib/auth/session";
import { unverifiedSessionPage } from "@/lib/auth/unverifiedSessionPage";
import { withVisitor } from "@/lib/http/visitor";
import { safeReturnTo } from "@/lib/utils/returnTo";

/**
 * `/events/*` doubles as the folder that holds the landing-page photos in
 * `public/events`, so `GET /events/owambe.jpg` reaches this proxy too. A request
 * that names a file is never a page — treating it as protected sent the browser
 * to `/login?returnTo=%2Fevents%2Fowambe.jpg` and the <img> got HTML back.
 */
const STATIC_FILE = /\.[a-z0-9]+$/i;

/** The addresses `next.config.ts` rewrites to the API. Keep the two in step. */
const API_PATHS = ["/backend/", "/auth/", "/public/guest/", "/public/orders/"];

/** Rewrites ignore case, so `/BACKEND/…` reaches the API as well. */
function isApiPath(pathname: string) {
  const path = `${pathname.toLowerCase()}/`;

  return API_PATHS.some((prefix) => path.startsWith(prefix));
}

function isProtectedRoute(pathname: string) {
  if (STATIC_FILE.test(pathname)) return false;

  // `/home` is deliberately absent: an organizer without a session sees the
  // workspace's own "create an account or log in" screen there, which explains
  // what is behind the door instead of bouncing them to a bare login card.
  return (
    pathname === "/settings" ||
    pathname.startsWith("/settings/") ||
    pathname === "/notifications" ||
    pathname === "/analytics" ||
    pathname === "/archived" ||
    pathname.startsWith("/archived/") ||
    pathname === "/events" ||
    pathname.startsWith("/events/")
  );
}

/** The log in / sign up pages: nothing to do there once someone is signed in. */
function isAuthRoute(pathname: string) {
  return (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/")
  );
}

function getSignInUrl(request: NextRequest) {
  const signInUrl = new URL("/login", request.url);

  const returnTo = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  signInUrl.searchParams.set("returnTo", returnTo);

  return signInUrl;
}

/** A page being opened, as opposed to a prefetch or an in-app navigation. */
function isPageLoad(request: NextRequest) {
  const destination = request.headers.get("sec-fetch-dest");

  return destination
    ? destination === "document"
    : (request.headers.get("accept") ?? "").includes("text/html");
}

/**
 * The browser drops the access cookie when it expires, and never sends the
 * refresh cookie with a page. So a page load without the first one goes through
 * `RESUME_PATH`, which the browser does send the second one to.
 *
 * Only real page loads: a prefetch must never spend a refresh token, and an
 * in-app navigation already has a client that renews the session itself.
 */
function resumeRedirect(request: NextRequest, returnTo: string) {
  const url = new URL(RESUME_PATH, request.url);
  url.searchParams.set("returnTo", returnTo);

  return noStore(NextResponse.redirect(url));
}

function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");

  return response;
}

/** Renews the session and carries on to the page that was asked for. */
async function resume(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  const { verdict, setCookies } = await renewSession(
    request.cookies.get(REFRESH_COOKIE)?.value,
    request.headers,
  );

  if (verdict === "unreachable") {
    // `/home` copes with an unreachable API itself; a guarded page must not render.
    return isProtectedRoute(new URL(returnTo, request.url).pathname)
      ? unverifiedSessionPage(request, returnTo)
      : noStore(NextResponse.redirect(new URL("/home", request.url)));
  }

  const destination = new URL(
    verdict === "authenticated" ? returnTo : "/login",
    request.url,
  );

  // `/login` with a `returnTo` is never bounced back here, so this cannot loop.
  if (verdict !== "authenticated") {
    destination.searchParams.set("returnTo", returnTo);
  }

  const response = noStore(NextResponse.redirect(destination));
  for (const cookie of setCookies) response.headers.append("set-cookie", cookie);

  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookie = request.headers.get("cookie");

  if (pathname === RESUME_PATH) return resume(request);

  // On its way to the API through a rewrite in `next.config.ts`.
  if (isApiPath(pathname)) {
    return NextResponse.next({ request: { headers: withVisitor(request.headers) } });
  }

  const hasAccess = request.cookies.has(SESSION_COOKIE);
  const canResume = !hasAccess && request.cookies.has(SESSION_HINT_COOKIE);

  // Log in / sign up: someone who is already signed in goes where they were
  // headed, or home. The session is verified first, so the form is only shown
  // to someone who really is signed out.
  if (isAuthRoute(pathname)) {
    const returnTo = request.nextUrl.searchParams.get("returnTo");

    /*
     * `/login?registered=1` is the hand-off from sign-up, and sign-up ends the
     * session it started. If that logout failed, the surviving session would
     * send the new organizer to `/home` — past the notice that tells them to log
     * in, and signed in on a password they typed once. The notice wins: the
     * form renders, and the login that follows overwrites whatever is left.
     */
    const handOffFromSignUp =
      request.nextUrl.searchParams.get("registered") === "1";

    if (handOffFromSignUp) return NextResponse.next();

    if (
      hasAccess &&
      (await verifySession(cookie, request.headers)).verdict === "authenticated"
    ) {
      return NextResponse.redirect(
        new URL(safeReturnTo(returnTo), request.url),
      );
    }

    // A `returnTo` means a renewal was already tried, or there was none to try.
    if (canResume && !returnTo && isPageLoad(request)) {
      return resumeRedirect(request, "/home");
    }

    return NextResponse.next();
  }

  /*
   * The landing page is for visitors, so a signed-in host who opens it — a
   * bookmark from before they joined, the back button, a typo — is sent to
   * `/home`. The decision is made here, not by the page's `SignedInRedirect`,
   * because that component can only run once the marketing bundle has
   * downloaded and hydrated: on a phone the host then waited seconds on a page
   * they did not ask for. Here it is settled before the first byte is sent.
   *
   * Only a request that carries a session cookie is worth the check. Everyone
   * else passes straight through — and so does a check that could not reach the
   * API, since the marketing page must never lock up behind `/auth/me`.
   *
   * A host who comes back after lunch has no access cookie left, only the hint
   * that there is a session to renew. A visitor has neither, so the page still
   * costs them no API call and no redirect.
   */
  if (pathname === "/") {
    if (canResume && isPageLoad(request)) {
      return resumeRedirect(request, "/home");
    }

    if (!hasAccess) return NextResponse.next();

    const check = await verifySession(cookie, request.headers);

    return check.verdict === "authenticated"
      ? NextResponse.redirect(new URL("/home", request.url))
      : NextResponse.next();
  }

  // Public pages don't require authentication.
  if (!isProtectedRoute(pathname)) {
    return NextResponse.next();
  }

  if (!hasAccess) {
    // The refresh cookie may be there even without the hint (a session from
    // before the hint existed), so every page load gets the one attempt.
    if (isPageLoad(request)) {
      return resumeRedirect(request, `${pathname}${request.nextUrl.search}`);
    }

    // In-app: the page's own requests renew the session, or ask for a log in.
    return canResume
      ? NextResponse.next()
      : NextResponse.redirect(getSignInUrl(request));
  }

  const check = await verifySession(cookie, request.headers);

  switch (check.verdict) {
    case "authenticated":
    case "unreachable":
      return NextResponse.next();

    case "unauthenticated":
      return NextResponse.redirect(getSignInUrl(request));
  }
}

export const config = {
  matcher: [
    "/",
    "/settings/:path*",
    "/archived/:path*",
    "/notifications",
    "/analytics",
    "/events/:path*",
    "/login/:path*",
    "/register/:path*",
    /*
     * Calls to the API. Spelled for any letter case: rewrites ignore case and
     * this list does not, so `/BACKEND/…` would otherwise go out unsigned.
     */
    "/([aA][uU][tT][hH])/:path*",
    "/([pP][uU][bB][lL][iI][cC])/([gG][uU][eE][sS][tT]|[oO][rR][dD][eE][rR][sS])/:path*",
    /*
     * Everything under `/backend` except two exact addresses: organizer images may
     * be 8 MB, and Vercel refuses a body over 4 MB that passes through here.
     * The API counts those two per signed-in organizer, not per address.
     */
    "/([bB][aA][cC][kK][eE][nN][dD])/((?!uploads/event-image$|uploads/moment-image$).*)",
  ],
};
