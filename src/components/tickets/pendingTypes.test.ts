import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TicketTypeInput } from "@/lib/api/billing";
import { addPending, dropPending, loadPending, seatsNeeded } from "./pendingTypes";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});
beforeEach(() => store.clear());

const type = (name: string, quantityTotal = 20) =>
  ({ name, priceKobo: 500_000, quantityTotal }) as TicketTypeInput;

describe("seats for a ticket type", () => {
  it("asks for the seats already committed plus the new tickets", () => {
    expect(seatsNeeded({ committedSeats: 30, authorisedCapacity: 30 }, 20)).toBe(50);
    expect(seatsNeeded({ committedSeats: 10, authorisedCapacity: 30 }, 25)).toBe(35);
  });

  it("offers no purchase when the event already owns enough seats", () => {
    expect(seatsNeeded({ committedSeats: 10, authorisedCapacity: 30 }, 20)).toBeNull();
  });

  it("offers a purchase for a big event, up to the most an event can hold", () => {
    expect(seatsNeeded({ committedSeats: 30, authorisedCapacity: 30 }, 70)).toBe(100);
    expect(seatsNeeded({ committedSeats: 30, authorisedCapacity: 30 }, 970)).toBe(1000);
    expect(seatsNeeded({ committedSeats: 30, authorisedCapacity: 30 }, 100_000)).toBeNull();
  });
});

describe("ticket types waiting for seats", () => {
  it("keeps one per name, so trying again never adds it twice", () => {
    addPending("ev", type("VIP"));
    addPending("ev", type("Regular"));
    addPending("ev", type("vip", 5));
    expect(loadPending("ev").map((t) => [t.name, t.quantityTotal])).toEqual([
      ["Regular", 20],
      ["vip", 5],
    ]);
  });

  it("forgets one that was saved by hand", () => {
    addPending("ev", type("VIP"));
    dropPending("ev", "VIP");
    expect(loadPending("ev")).toEqual([]);
  });
});
