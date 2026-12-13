import { describe, expect, it } from "vitest";

import type { PlanSummary } from "@/lib/api/plans";

import { planAction } from "./planActions";

const base: PlanSummary = {
  plan: "free",
  status: "free",
  period: null,
  queued: null,
  expired: null,
  events: { used: 0, limit: 5, remaining: 5, periodStart: "2026-12-01", resetsAt: "2027-01-01" },
  memoriesPhotosPerNewEvent: 20,
  memoriesStorageBytes: 1,
  moments: { count: 0 },
  features: { enhanced_memories_gallery: false, bulk_memories_downloads: false, exportable_reports: false },
  monthlyPriceKobo: 0,
  memoriesPacks: [],
};
const plus: PlanSummary = {
  ...base,
  plan: "plus",
  status: "active",
  period: { start: "2026-12-01", end: "2027-01-01", granted: false },
};

describe("planAction", () => {
  it("on Free: Free is current, paid plans start now", () => {
    expect(planAction(base, "free").kind).toBe("current");
    expect(planAction(base, "pro").kind).toBe("start");
  });

  it("on a paid month: higher upgrades now, same renews, lower waits, Free means not renewing", () => {
    expect(planAction(plus, "pro").kind).toBe("upgrade");
    expect(planAction(plus, "plus").kind).toBe("renew");
    expect(planAction({ ...plus, plan: "pro" }, "plus").kind).toBe("downgrade");
    expect(planAction(plus, "free")).toEqual({ kind: "free-later", endsAt: "2027-01-01" });
  });

  it("only one month can wait, but upgrading is still possible", () => {
    const queued = { ...plus, queued: { plan: "plus" as const, start: "2027-01-01", end: "2027-02-01" } };
    expect(planAction(queued, "plus").kind).toBe("unavailable");
    expect(planAction(queued, "pro").kind).toBe("upgrade");
  });

  it("a plan granted by Arvent can't be bought over", () => {
    const granted = { ...plus, period: { start: "2026-12-01", end: null, granted: true } };
    expect(planAction(granted, "plus").kind).toBe("current");
    expect(planAction(granted, "pro").kind).toBe("unavailable");
  });
});
