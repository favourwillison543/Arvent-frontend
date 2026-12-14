import { describe, expect, it } from "vitest";

import { createIntent } from "./intent";

describe("createIntent", () => {
  it("keeps one key while the same request is retried", () => {
    const intent = createIntent();
    expect(intent.key({ a: 1 })).toBe(intent.key({ a: 1 }));
    // Short keys are tied to an address; the API only trusts long ones alone.
    expect(intent.key({ a: 1 }).length).toBeGreaterThanOrEqual(32);
  });

  it("starts a new key when the request changes or has already worked", () => {
    const intent = createIntent();
    const first = intent.key({ a: 1 });
    const second = intent.key({ a: 2 });
    expect(second).not.toBe(first);
    intent.done();
    expect(intent.key({ a: 2 })).not.toBe(second);
  });
});
