import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/http/client", () => ({ http: { get } }));

import { getWholeGateList, withArrival } from "./gate";

const row = (id: string, checkedInSeats = 0) => ({ id, name: id, seats: 2, checkedInSeats, remainingSeats: 2 - checkedInSeats, checkedInAt: null });
const summary = { expected: 3, checkedIn: 1 };

beforeEach(() => get.mockReset());

describe("the door list", () => {
  it("follows every page, so guest 101 can be found at the gate", async () => {
    get
      .mockResolvedValueOnce({ items: [row("a"), row("b")], nextCursor: "c2", summary })
      .mockResolvedValueOnce({ items: [row("c")], nextCursor: null, summary });

    const list = await getWholeGateList("e1", { search: "x" });

    expect(list.guests.map((guest) => guest.id)).toEqual(["a", "b", "c"]);
    expect(get).toHaveBeenLastCalledWith("/events/e1/gate-list?q=x&cursor=c2&limit=100");
  });

  it("counts a party once, however many times its people arrive", async () => {
    get.mockResolvedValue({ items: [row("a"), row("b", 2)], nextCursor: null, summary });
    const list = await getWholeGateList("e1");

    const first = withArrival(list, row("a", 1));
    const second = withArrival(first, row("a", 2));

    expect(first.attendance?.checkedIn).toBe(2);
    expect(second.attendance?.checkedIn).toBe(2);
    expect(second.guests[0]).toMatchObject({ checkedInCount: 2, remainingSeats: 0 });
    expect(withArrival(list, row("gone", 1))).toBe(list);
  });
});
