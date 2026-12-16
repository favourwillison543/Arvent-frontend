import { beforeEach, describe, expect, it, vi } from "vitest";

const { request, refresh, expired, check } = vi.hoisted(() => ({
  request: vi.fn(), refresh: vi.fn(), expired: vi.fn(), check: vi.fn(),
}));

vi.mock("axios", () => ({
  default: Object.assign(request, { isAxiosError: () => true, isCancel: () => false }),
}));
vi.mock("@/lib/auth/refresh", () => ({ refreshSession: refresh }));
vi.mock("@/lib/auth/sessionEvents", () => ({ notifySessionExpired: expired }));
vi.mock("@/lib/http/connection", async (original) => ({
  ...(await original<typeof import("./connection")>()),
  checkConnection: check,
}));

import { http } from "./client";
import { isSessionExpiredError } from "./errors";

const rejected = { response: { status: 401, data: { code: "UNAUTHENTICATED", detail: "Please sign in to continue." } } };

beforeEach(() => [request, refresh, expired, check].forEach((mock) => mock.mockReset()));

describe("an expired access cookie", () => {
  it("is a lost connection, not a lost session, when nobody answers the renewal", async () => {
    request.mockRejectedValue(rejected);
    refresh.mockResolvedValue("unreachable");

    const error = await http.get("/events").catch((cause: unknown) => cause);

    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    expect(isSessionExpiredError(error)).toBe(false);
    expect(expired).not.toHaveBeenCalled();
    expect(check).toHaveBeenCalled();
  });

  it("still asks for a log in when the API refuses the renewal", async () => {
    request.mockRejectedValue(rejected);
    refresh.mockResolvedValue("refused");

    const error = await http.get("/events").catch((cause: unknown) => cause);

    expect(isSessionExpiredError(error)).toBe(true);
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("replays the request once after a renewal", async () => {
    request.mockRejectedValueOnce(rejected).mockResolvedValue({ data: { ok: true } });
    refresh.mockResolvedValue("renewed");

    await expect(http.get("/events")).resolves.toEqual({ ok: true });
    expect(request).toHaveBeenCalledTimes(2);
  });
});
