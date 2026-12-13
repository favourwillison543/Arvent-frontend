import { beforeEach, describe, expect, it, vi } from "vitest";

const { get, put } = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));

vi.mock("@/lib/http/client", () => ({ http: { get, post: vi.fn(), patch: vi.fn(), put, delete: vi.fn() } }));

import { checkout, payouts } from "@/lib/api/billing";

beforeEach(() => get.mockReset());

describe("payouts", () => {
  it("unwraps the bank list: the API answers { banks: [...] }, and the form maps over it", async () => {
    get.mockResolvedValue({ banks: [{ name: "Test Bank", code: "058" }] });

    expect(await payouts.banks()).toEqual([{ name: "Test Bank", code: "058" }]);
    expect(get).toHaveBeenCalledWith("/payouts/banks");
  });
});

describe("ticket arrival", () => {
  it("is sent for one ticket, at the address the order cookie belongs to", async () => {
    put.mockResolvedValue({ order: {} });

    await checkout.arrival("AO-1", "7K2P9-XQ4M3", "running_late");

    expect(put).toHaveBeenCalledWith(
      "/public/orders/AO-1/tickets/7K2P9-XQ4M3/arrival",
      { status: "running_late" },
      { baseURL: expect.any(String) },
    );
  });
});
