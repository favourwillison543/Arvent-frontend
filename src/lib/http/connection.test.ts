import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const health = vi.fn();
const nav = { onLine: true };
let connection: typeof import("./connection");

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  health.mockReset();
  nav.onLine = true;
  vi.stubGlobal("window", { addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal("navigator", nav);
  vi.stubGlobal("fetch", health);
  connection = await import("./connection");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the connection warning", () => {
  it("says nothing when the API still answers: one dropped request is a blip", async () => {
    health.mockResolvedValue({ status: 200 });
    await connection.checkConnection();
    expect(connection.getConnection()).toBe("online");
  });

  it("knows the API is unreachable while the browser says it is online, and recovers by itself", async () => {
    health.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue({ status: 200 });
    await connection.checkConnection();
    expect(connection.getConnection()).toBe("unreachable");

    await vi.advanceTimersByTimeAsync(3000);
    expect(connection.getConnection()).toBe("restored");
    await vi.advanceTimersByTimeAsync(3000);
    expect(connection.getConnection()).toBe("online");
  });

  it("asks less and less often, never more than every 30 seconds", async () => {
    health.mockResolvedValue({ status: 500 });
    await connection.checkConnection();
    await vi.advanceTimersByTimeAsync(38_000);
    expect(health).toHaveBeenCalledTimes(5);
    await vi.advanceTimersByTimeAsync(300_000);
    expect(health).toHaveBeenCalledTimes(15);
  });

  it("does not ask the API anything while the browser is offline", async () => {
    nav.onLine = false;
    await connection.checkConnection();
    expect(connection.getConnection()).toBe("offline");
    expect(health).not.toHaveBeenCalled();
  });

  it("only mentions a restored connection after a warning", () => {
    connection.reportReachable();
    expect(connection.getConnection()).toBe("online");
  });

  it("tells an API that answered from one that did not", () => {
    expect(connection.isUnanswered(undefined)).toBe(true);
    expect(connection.isUnanswered({ status: 503, data: "<html>" })).toBe(true);
    expect(connection.isUnanswered({ status: 500, data: "Internal Server Error" })).toBe(true);
    expect(connection.isUnanswered({ status: 500, data: { code: "INTERNAL" } })).toBe(false);
    for (const status of [401, 403, 404, 429]) expect(connection.isUnanswered({ status, data: {} })).toBe(false);
  });
});
