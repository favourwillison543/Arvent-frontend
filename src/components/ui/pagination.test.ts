import { describe, expect, it } from "vitest";

import { pageOf } from "./DataTable";

const items = Array.from({ length: 19 }, (_, i) => i + 1);

describe("pagination", () => {
  it("cuts a long list into pages", () => {
    expect(pageOf(items, 0, 8)).toMatchObject({
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      hasPrevious: false,
      hasNext: true,
      position: "1–8 of 19",
    });
    expect(pageOf(items, 2, 8)).toMatchObject({
      rows: [17, 18, 19],
      hasPrevious: true,
      hasNext: false,
      position: "17–19 of 19",
    });
  });

  it("needs no page buttons when everything fits", () => {
    expect(pageOf(items.slice(0, 8), 0, 8)).toMatchObject({ hasPrevious: false, hasNext: false });
    expect(pageOf([], 0, 8)).toMatchObject({ rows: [], hasPrevious: false, hasNext: false });
  });

  it("falls back to the last page when the list gets shorter", () => {
    expect(pageOf(items.slice(0, 9), 2, 8)).toMatchObject({ rows: [9], current: 1, hasNext: false });
  });
});
