import { describe, expect, it } from "vitest";

import { ApiError } from "./errors";
import { nextCheck, outOfChecks } from "./paymentCheck";

const state = (over = {}) => ({
  dataUpdateCount: 1,
  errorUpdateCount: 0,
  error: null as unknown,
  ...over,
});
const failed = (status: number) =>
  state({ error: new ApiError({ message: "x", status, code: "X" }) });

describe("checking a payment after Paystack", () => {
  it("asks again while the payment is pending and stops once it is settled", () => {
    expect(nextCheck(state(), false)).toBe(2500);
    expect(nextCheck(state(), true)).toBe(false);
  });

  it("keeps asking through problems that say nothing about the payment", () => {
    for (const status of [0, 408, 429, 500, 502, 503])
      expect(nextCheck(failed(status), false)).toBe(2500);
  });

  it("stops when the API refuses", () => {
    for (const status of [401, 403, 404])
      expect(nextCheck(failed(status), false)).toBe(false);
  });

  it("gives up in the end, counting failed checks too", () => {
    const last = state({ dataUpdateCount: 6, errorUpdateCount: 30 });
    expect(outOfChecks(last)).toBe(true);
    expect(nextCheck(last, false)).toBe(false);
  });
});
