import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renewSession, verifySession } from "@/lib/auth/session";

/**
 * `/auth/me` answers for the access cookie alone; `/auth/refresh` rotates the
 * pair in `Set-Cookie` headers. A refresh token works once, and replaying an old
 * one ends the session, so how the new pair is handed on matters.
 */

const API = "https://api.test";
const COOKIE = "arvent_at=old; arvent_rt=keep";

function reply(status: number, cookies: string[] = []) {
  return new Response(status === 204 ? null : JSON.stringify({ status }), {
    status,
    headers: cookies.map(
      (cookie) => ["set-cookie", cookie] as [string, string],
    ),
  });
}

function stubFetch(...replies: Response[]) {
  const fetchMock = vi.fn<typeof fetch>();

  for (const response of replies) fetchMock.mockResolvedValueOnce(response);

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv("API_URL", API);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("verifySession", () => {
  it("believes the API, not the presence of a cookie", async () => {
    const fetchMock = stubFetch(reply(200));

    await expect(verifySession(COOKIE)).resolves.toEqual({
      verdict: "authenticated",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API}/auth/me`,
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ cookie: COOKIE }),
      }),
    );
  });

  it("never spends a refresh token on a rejected access cookie", async () => {
    const fetchMock = stubFetch(reply(401));

    await expect(verifySession(COOKIE)).resolves.toEqual({
      verdict: "unauthenticated",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a server fault before giving up", async () => {
    const fetchMock = stubFetch(reply(502), reply(200));

    await expect(verifySession(COOKIE)).resolves.toEqual({
      verdict: "authenticated",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never claims the session ended when the API is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch(reply(503), reply(503));

    const check = await verifySession(COOKIE);

    expect(check.verdict).toBe("unreachable");
  });

  it("does not call the API without a cookie", async () => {
    const fetchMock = stubFetch();

    await expect(verifySession(null)).resolves.toEqual({
      verdict: "unauthenticated",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("renewSession", () => {
  it("hands the new cookies back exactly as the API wrote them", async () => {
    const lines = [
      "arvent_at=new; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
      "arvent_rt=rotated; Path=/auth; HttpOnly; Secure; SameSite=None; Partitioned",
    ];
    const fetchMock = stubFetch(reply(200, lines));

    await expect(renewSession("keep", new Headers({ "user-agent": "Test Browser" }))).resolves.toEqual({
      verdict: "authenticated",
      setCookies: lines,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API}/auth/refresh`,
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          cookie: "arvent_rt=keep",
          "user-agent": "Test Browser",
        }),
      }),
    );
  });

  it("shares one rotation between tabs opened together", async () => {
    const fetchMock = stubFetch(reply(200, ["arvent_at=new; Path=/"]));

    const [first, second] = await Promise.all([
      renewSession("shared"),
      renewSession("shared"),
    ]);

    expect(first).toEqual(second);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("is signed out when the API refuses the token, or there is none", async () => {
    const fetchMock = stubFetch(reply(401));

    expect((await renewSession("expired")).verdict).toBe("unauthenticated");
    expect((await renewSession(undefined)).verdict).toBe("unauthenticated");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([429, 503])("treats a %i as a blip, not a sign-out", async (status) => {
    stubFetch(reply(status));

    await expect(renewSession("keep")).resolves.toEqual({
      verdict: "unreachable",
      setCookies: [],
    });
  });
});
