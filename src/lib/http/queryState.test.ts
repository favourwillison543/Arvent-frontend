import { describe, expect, it } from "vitest";

import { ApiError, isTemporaryError } from "./errors";
import { isFirstLoad, loadError } from "./queryState";

const failure = (status: number) => new ApiError({ message: "x", status, code: "X" });

describe("what a screen shows when a query fails", () => {
  it.each([0, 429, 500, 503])("keeps loaded content through a temporary failure (%s)", (status) => {
    expect(loadError({ data: { id: 1 }, error: failure(status) })).toBeNull();
    expect(loadError({ data: undefined, error: failure(status) })).toMatchObject({ status });
  });

  it.each([401, 403, 404])("still shows a refusal (%s), even over loaded content", (status) => {
    expect(isTemporaryError(failure(status))).toBe(false);
    expect(loadError({ data: { id: 1 }, error: failure(status) })).toMatchObject({ status });
  });

  it("treats a query paused by the browser being offline as loading, not as empty", () => {
    expect(isFirstLoad({ isPending: true, fetchStatus: "paused" })).toBe(true);
    expect(isFirstLoad({ isPending: false, fetchStatus: "paused" })).toBe(false);
    expect(isFirstLoad({ isPending: true, fetchStatus: "idle" })).toBe(false);
  });
});
