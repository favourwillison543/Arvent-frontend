import { describe, expect, it } from "vitest";

import { axisTop, barLabel, change, labelled, rangeText, shortNaira } from "./finance";

describe("the Revenue page's dates and sums", () => {
  it("writes ranges in Lagos days, with an exclusive end", () => {
    // Midnight 1 December to midnight 8 December in Lagos (UTC+1).
    expect(rangeText({ from: "2026-11-30T23:00:00.000Z", to: "2026-12-07T23:00:00.000Z" })).toBe("1 Dec – 7 Dec 2026");
    expect(rangeText({ from: "2026-12-12T23:00:00.000Z", to: "2026-12-13T10:00:00.000Z" })).toBe("13 Dec 2026");
    expect(rangeText({ from: "2025-12-30T23:00:00.000Z", to: "2026-01-01T23:00:00.000Z" })).toBe("31 Dec 2025 – 1 Jan 2026");
    expect(rangeText({ from: null, to: "2026-12-13T10:00:00.000Z" })).toBe("Up to 13 Dec 2026");
  });

  it("labels bars from the API's own clock", () => {
    expect(barLabel("2026-12-13T14", "hour")).toBe("14:00");
    expect(barLabel("2026-12-13T00", "day")).toBe("13 Dec");
    expect(barLabel("2026-12-07T00", "week", true)).toBe("Week of 7 Dec 2026");
    expect(barLabel("2026-12-01T00", "month", true)).toBe("December 2026");
  });

  it("picks a round axis at or above the tallest bar", () => {
    expect(axisTop(0)).toBe(0);
    expect(axisTop(1_000)).toBe(1_000);
    expect(axisTop(21_000)).toBe(25_000);
    expect(axisTop(510_000)).toBe(1_000_000);
    expect(shortNaira(12_500_000)).toBe("₦125K");
  });

  it("compares only with something", () => {
    expect(change(150, 100)).toBe(50);
    expect(change(50, 100)).toBe(-50);
    expect(change(50, 0)).toBeNull();
  });

  it("labels the first and last bar and no more than fit", () => {
    const some = labelled(31, 5);
    expect(some.size).toBe(5);
    expect(some.has(0) && some.has(30)).toBe(true);
    expect(labelled(1, 5).size).toBe(1);
  });
});
