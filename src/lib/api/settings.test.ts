import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/lib/http/client", () => ({ http: { get, post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

import { getMyPlan } from "@/lib/api/plans";
import { getPublicGuestList } from "@/lib/api/public";

beforeEach(() => get.mockReset());

describe("plan limits and the public guest list", () => {
  it("reads the organiser's plan limits for the Memories form", async () => {
    get.mockResolvedValue({ plan: "free", limits: { memoriesPhotosPerEvent: 20, memoriesStorageBytes: 524288000 } });

    expect((await getMyPlan()).limits.memoriesPhotosPerEvent).toBe(20);
    expect(get).toHaveBeenCalledWith("/plans/me");
  });

  it("reads who's coming for the invitation", async () => {
    get.mockResolvedValue({ visible: false });

    expect(await getPublicGuestList("party-1")).toEqual({ visible: false });
    expect(get).toHaveBeenCalledWith("/public/events/party-1/guest-list");
  });
});
