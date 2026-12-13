import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/lib/http/client", () => ({ http: { get, post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

import { getMyPlan } from "@/lib/api/plans";
import { getPublicGuestList } from "@/lib/api/public";

beforeEach(() => get.mockReset());

describe("plan limits and the public guest list", () => {
  it("reads the organiser's plan and usage", async () => {
    get.mockResolvedValue({ plan: "free", memoriesPhotosPerNewEvent: 20, events: { used: 1, limit: 5 } });

    const plan = await getMyPlan();
    expect(plan.memoriesPhotosPerNewEvent).toBe(20);
    expect(plan.events.limit).toBe(5);
    expect(get).toHaveBeenCalledWith("/plans/me");
  });

  it("reads who's coming for the invitation", async () => {
    get.mockResolvedValue({ visible: false });

    expect(await getPublicGuestList("party-1")).toEqual({ visible: false });
    expect(get).toHaveBeenCalledWith("/public/events/party-1/guest-list");
  });
});
