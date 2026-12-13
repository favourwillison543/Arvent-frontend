import { NextResponse, type NextRequest } from "next/server";

import { appearanceFromCookie } from "@/lib/theme/appearance";

/** Every interpolated value in the error page comes from the request URL. */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * The session could not be verified: the API is down, a gateway answered with
 * an error, or the check timed out. Rendering the protected page would show it
 * to someone we cannot identify, so the route answers 503 — with a page the
 * organizer can act on instead of a bare line of text.
 */
export function unverifiedSessionPage(
  request: NextRequest,
  target = `${request.nextUrl.pathname}${request.nextUrl.search}`,
) {
  const appearance = appearanceFromCookie(request.headers.get("cookie") ?? "");
  const retryHref = escapeHtml(target);
  const signInHref = escapeHtml(
    `/login?returnTo=${encodeURIComponent(target)}`,
  );

  // Self-contained on purpose: a failed navigation should not depend on the
  // stylesheet or JS bundle it just failed to reach.
  const html = `<!doctype html>
<html lang="en" data-appearance="${appearance}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Arvent · Connection problem</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f7f4eb; --fg: #18181b; --muted: #6b6b66;
        --border: #d8d8d0; --surface: #fcfcf9;
        --brand: #dcf91c; --brand-fg: #18181b;
      }
      :root[data-appearance="dark"] {
        color-scheme: dark;
        --bg: #101013; --fg: #f5f4ef; --muted: #a5a4a0;
        --border: #2f2f35; --surface: #17171a;
      }
      @media (prefers-color-scheme: dark) {
        :root[data-appearance="system"] {
          color-scheme: dark;
          --bg: #101013; --fg: #f5f4ef; --muted: #a5a4a0;
          --border: #2f2f35; --surface: #17171a;
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0; min-height: 100dvh; display: grid; place-items: center;
        padding: 24px; background: var(--bg); color: var(--fg);
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      main {
        width: 100%; max-width: 27rem; padding: 28px;
        background: var(--surface); border: 1px solid var(--border);
        border-radius: 24px;
      }
      .eyebrow {
        margin: 0 0 14px; font-size: 11px; font-weight: 600;
        letter-spacing: .16em; text-transform: uppercase; color: var(--muted);
      }
      h1 { margin: 0; font-size: 1.5rem; line-height: 1.15; letter-spacing: -.02em; }
      .body { margin: 12px 0 0; font-size: .9375rem; line-height: 1.55; color: var(--muted); }
      .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
      a {
        display: inline-flex; align-items: center; justify-content: center;
        height: 44px; padding: 0 20px; border-radius: 999px;
        font-size: .9375rem; font-weight: 600; text-decoration: none;
        border: 2px solid var(--fg); color: var(--fg);
      }
      a.primary { background: var(--brand); color: var(--brand-fg); }
      a.secondary { border-color: var(--border); }
      a:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
      .foot { margin: 18px 0 0; font-size: .75rem; color: var(--muted); }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">Connection problem</p>
      <h1>We couldn’t verify your session.</h1>
      <p class="body">
        The Arvent API didn’t answer, so this page is staying locked for a
        moment. Nothing was lost — your drafts and RSVPs are safe.
      </p>
      <div class="actions">
        <a class="primary" href="${retryHref}">Try again</a>
        <a class="secondary" href="${signInHref}">Log in again</a>
      </div>
      <p class="foot">If this keeps happening, the Arvent API may be down.</p>
    </main>
  </body>
</html>`;

  return new NextResponse(html, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "5",
    },
  });
}
