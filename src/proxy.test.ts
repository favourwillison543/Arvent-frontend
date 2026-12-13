import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "@/proxy";

const APP = "https://app.test";
const PAGE = { "sec-fetch-dest": "document" };
const IN_APP = { "sec-fetch-dest": "empty" };

function open(path: string, cookie = "", headers: Record<string, string> = PAGE) {
  return proxy(
    new NextRequest(`${APP}${path}`, {
      headers: { ...headers, ...(cookie ? { cookie } : {}) },
    }),
  );
}

function stubApi(status: number, cookies: string[] = []) {
  const fetchMock = vi.fn<typeof fetch>(
    async () =>
      new Response("{}", {
        status,
        headers: cookies.map((c) => ["set-cookie", c] as [string, string]),
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const goesTo = (response: Response) =>
  response.headers.get("location")?.replace(APP, "") ?? null;
const resumeTo = (path: string) =>
  `/auth/resume?returnTo=${encodeURIComponent(path)}`;

beforeEach(() => vi.stubEnv("API_URL", "https://api.test"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("coming back after the access cookie expired", () => {
  it("renews before a guarded page, keeping its address", async () => {
    expect(goesTo(await open("/events/e1?tab=guests", "arvent_si=1"))).toBe(
      resumeTo("/events/e1?tab=guests"),
    );
    // A session from before the hint cookie existed.
    expect(goesTo(await open("/settings"))).toBe(resumeTo("/settings"));
  });

  it("renews on the landing page and a bare /login, then goes home", async () => {
    expect(goesTo(await open("/", "arvent_si=1"))).toBe(resumeTo("/home"));
    expect(goesTo(await open("/login", "arvent_si=1"))).toBe(resumeTo("/home"));
  });

  it("leaves visitors on the landing page without asking the API", async () => {
    const fetchMock = stubApi(401);

    expect(goesTo(await open("/"))).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never spends a refresh token on an in-app navigation or prefetch", async () => {
    expect(goesTo(await open("/settings", "arvent_si=1", IN_APP))).toBeNull();
    expect(goesTo(await open("/settings", "", IN_APP))).toBe(
      "/login?returnTo=%2Fsettings",
    );
  });
});

describe("calls on their way to the API", () => {
  it.each([
    "/backend/events",
    "/BACKEND/events",
    "/auth/login",
    "/public/guest/notifications",
    "/public/orders/ARV-1",
  ])("%s carries the signed visitor, not a forged one", async (path) => {
    vi.stubEnv("FRONTEND_PROXY_SECRET", "a".repeat(40));
    vi.stubEnv("VISITOR_IP_HEADER", "x-forwarded-for");

    const response = await open(path, "arvent_si=1", {
      "x-forwarded-for": "197.211.61.57",
      "x-arvent-visitor": "v1,1,6.6.6.6,forged",
    });

    expect(goesTo(response)).toBeNull();
    expect(response.headers.get("x-middleware-request-x-arvent-visitor")).toMatch(
      /^v1,\d+,197\.211\.61\.57,/,
    );
  });

  it("only the two organizer image addresses go unsigned", () => {
    const matches = (url: string) =>
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url,
        headers: { "content-type": "multipart/form-data; boundary=x" },
      });

    expect(matches("/backend/uploads/event-image")).toBe(false);
    expect(matches("/backend/uploads/moment-image")).toBe(false);

    // Calling a request an upload is not enough to lose the signature.
    for (const url of [
      "/backend/auth/login",
      "/BACKEND/auth/login",
      "/Auth/login",
      "/auth/resume",
      "/PUBLIC/orders/ARV-1",
      "/public/Guest/notifications",
      "/backend/public/events/a-party/rsvp",
      "/backend/public/events/a-party/memories",
      "/backend/uploads/event-image/more",
      "/backend/x/uploads/event-image",
    ]) {
      expect(matches(url), url).toBe(true);
    }
  });

  it("the session check for a page carries the visitor too", async () => {
    vi.stubEnv("FRONTEND_PROXY_SECRET", "a".repeat(40));
    vi.stubEnv("VISITOR_IP_HEADER", "x-forwarded-for");
    const fetchMock = stubApi(200);

    await open("/settings", "arvent_at=ok", { "x-forwarded-for": "197.211.61.57" });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("x-arvent-visitor")).toMatch(/^v1,\d+,197\.211\.61\.57,/);
  });
});

describe("/auth/resume", () => {
  it("sets the new pair and carries on", async () => {
    const pair = ["arvent_at=n; Path=/; Partitioned", "arvent_rt=n; Path=/auth; Partitioned"];
    stubApi(200, pair);

    const response = await open(resumeTo("/events/e1"), "arvent_rt=good-1");

    expect(goesTo(response)).toBe("/events/e1");
    expect(response.headers.getSetCookie()).toEqual(pair);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("asks for a log in once when the token is expired or invalid", async () => {
    stubApi(401, ["arvent_si=; Path=/; Max-Age=0"]);

    const response = await open(resumeTo("/events/e1"), "arvent_rt=dead; arvent_si=1");

    expect(goesTo(response)).toBe("/login?returnTo=%2Fevents%2Fe1");
    expect(response.headers.getSetCookie()).toEqual(["arvent_si=; Path=/; Max-Age=0"]);
    // No loop, even in a browser that kept the hint.
    expect(goesTo(await open("/login?returnTo=%2Fevents%2Fe1", "arvent_si=1"))).toBeNull();
  });

  it("does not sign anyone out when the API is down", async () => {
    stubApi(503);

    const guarded = await open(resumeTo("/settings"), "arvent_rt=down-1");
    expect(guarded.status).toBe(503);
    expect(guarded.headers.getSetCookie()).toEqual([]);

    expect(goesTo(await open(resumeTo("/home"), "arvent_rt=down-2"))).toBe("/home");
  });

  it("only ever returns to this site", async () => {
    stubApi(200);

    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test"]) {
      expect(goesTo(await open(resumeTo(bad), "arvent_rt=good-2"))).toBe("/home");
    }
  });
});
