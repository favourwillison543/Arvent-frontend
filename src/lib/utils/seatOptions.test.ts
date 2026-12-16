import { describe, expect, it } from "vitest";

import { FREE_SEATS, seatOptionFor } from "./seatOptions";

describe("seatOptionFor", () => {
  it("needs nothing up to the 30 included seats", () => {
    expect(seatOptionFor(1, FREE_SEATS)).toBeNull();
    expect(seatOptionFor(30, FREE_SEATS)).toBeNull();
    expect(seatOptionFor(Number.NaN, FREE_SEATS)).toBeNull();
  });

  it("offers the smallest capacity that fits: 50, then 100", () => {
    expect(seatOptionFor(31, FREE_SEATS)).toBe(50);
    expect(seatOptionFor(50, FREE_SEATS)).toBe(50);
    expect(seatOptionFor(51, FREE_SEATS)).toBe(100);
    expect(seatOptionFor(100, 50)).toBe(100);
  });

  it("sells exactly the number asked for above 100", () => {
    expect(seatOptionFor(101, FREE_SEATS)).toBe(101);
    expect(seatOptionFor(1000, 100)).toBe(1000);
  });

  it("offers nothing past the limit or for part of a person", () => {
    expect(seatOptionFor(100_001, FREE_SEATS)).toBeNull();
    expect(seatOptionFor(150.5, FREE_SEATS)).toBeNull();
  });

  it("asks for nothing when the event already owns enough", () => {
    expect(seatOptionFor(120, 150)).toBeNull();
  });
});
