/* This app's own address. Emails, share previews and canonical links all put a
   path behind it, so it must be the web app (port 3000 in development) and never
   the API. */

const DEV_URL = "http://localhost:3000";
const DEPLOYED_URL = "https://arvent-frontend.vercel.app";

/** An address that only exists on the machine that built the bundle. */
const LOOPBACK = /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?$/i;

/**
 * `NEXT_PUBLIC_*` is inlined by `next build` from whatever `.env` the build can
 * see, so a local `.env` — the one that says `http://localhost:3000` — used to
 * end up baked into the deployed bundle, and every canonical link, share card,
 * email link and `Origin` header pointed at the developer's machine.
 *
 * Outside `next dev` a loopback address is never the site, so it is ignored and
 * the deployed link is used instead. A real configured address still wins.
 */
function configuredUrl() {
  const value = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");

  if (!value) return "";

  if (process.env.NODE_ENV !== "development" && LOOPBACK.test(value)) return "";

  return value;
}

export const SITE_URL =
  configuredUrl() ||
  (process.env.NODE_ENV === "development" ? DEV_URL : DEPLOYED_URL);

/** A full URL for a path on this app. */
export function sitePath(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * The path of a link, whatever host it names.
 *
 * Some addresses arrive already built — a guest's `manageUrl`, an event's
 * `shareUrl` — and the API builds them from its own idea of where this app
 * lives. A deployed API whose `APP_URL` still says `http://localhost:3000`
 * therefore hands out links that open on the developer's machine and nowhere
 * else. Only the path is kept: the host that served the page is the one the
 * person holding the link can actually reach.
 */
export function sitePathOf(link: string): string {
  const value = link.trim();

  // A bare fragment is a token, not an address to re-base.
  if (!value || value.startsWith("#")) return value;

  try {
    const url = new URL(value, SITE_URL);

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}

/** `link`, addressed at this app rather than at the host the API named. */
export function siteLink(link: string): string {
  const path = sitePathOf(link);

  if (!path) return "";

  const origin =
    typeof window === "undefined" ? SITE_URL : window.location.origin;

  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
