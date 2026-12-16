import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The launch bug fixes (Google Doc "ARVENT — Launch Bug Fixes"), at the API layer:
 * the calls the screens make, with the exact paths and bodies the backend takes.
 */
const { get, post, put } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));

vi.mock("@/lib/http/client", () => ({
  http: { get, post, put, patch: vi.fn(), delete: vi.fn() },
}));

import { getAllGuests, getGuests } from "@/lib/api/guests";
import {
  getMyRsvp,
  getPublicEvents,
  reconfirmGuest,
  requestPassRecoveryCode,
  requestTicketAccessCode,
  setArrival,
  verifyPassRecoveryCode,
  verifyTicketAccessCode,
} from "@/lib/api/public";

const guest = { id: "g1", name: "Ada", rsvpStatus: "going", additionalGuestCount: 2 };

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  put.mockReset();
});

describe("§2 guest list paging", () => {
  it("sends only query keys the API accepts", async () => {
    get.mockResolvedValue({ items: [], nextCursor: null });

    await getGuests("e1", { status: "going", q: "ada", reconfirmation: "asked", limit: 10 });

    expect(get).toHaveBeenCalledWith("/events/e1/guests?status=going&q=ada&reconfirmation=asked&limit=10");
  });

  it("follows nextCursor so counts aren't capped at the first page", async () => {
    get
      .mockResolvedValueOnce({ items: [{ id: "1" }], nextCursor: "c2", summary: { expectedAttendees: 6 } })
      .mockResolvedValueOnce({ items: [{ id: "2" }], nextCursor: null });

    const all = await getAllGuests("e1");

    expect(all.items.map((g) => g.id)).toEqual(["1", "2"]);
    expect(all.summary).toEqual({ expectedAttendees: 6 });
    expect(get).toHaveBeenLastCalledWith("/events/e1/guests?limit=100&cursor=c2");
  });
});

describe("§11 discover filters on the API", () => {
  it("passes the city to the backend instead of matching addresses in the browser", async () => {
    get.mockResolvedValue({ items: [], nextCursor: null });

    await getPublicEvents({ city: "Port Harcourt", limit: 50 });

    expect(get).toHaveBeenCalledWith("/public/events?city=Port+Harcourt&limit=50");
  });

  it("asks for everything when no filter is set", async () => {
    get.mockResolvedValue({ items: [], nextCursor: null });

    await getPublicEvents();

    expect(get).toHaveBeenCalledWith("/public/events");
  });
});

describe("§14 RSVP restore, §12 recovery, §13 arrival, §3 reconfirm", () => {
  it("reads the saved RSVP for the event's cookie", async () => {
    get.mockResolvedValue({ signedIn: true, guest });

    expect(await getMyRsvp("party-1")).toEqual({ signedIn: true, guest });
    expect(get).toHaveBeenCalledWith("/public/events/party-1/my-rsvp");
  });

  it("recovers a session by pass reference + emailed code", async () => {
    post.mockResolvedValueOnce({ message: "sent" }).mockResolvedValueOnce({ guest });

    await requestPassRecoveryCode("party-1", "K7M2-P9QX");
    const recovered = await verifyPassRecoveryCode("party-1", "K7M2-P9QX", "123456");

    expect(post).toHaveBeenNthCalledWith(1, "/public/events/party-1/guest-access/pass/request-code", {
      passReference: "K7M2-P9QX",
    });
    expect(post).toHaveBeenNthCalledWith(2, "/public/events/party-1/guest-access/pass/verify", {
      passReference: "K7M2-P9QX",
      code: "123456",
    });
    expect(recovered).toEqual(guest);
  });

  it("sends arrival updates for the named event", async () => {
    put.mockResolvedValue({ guest });

    await setArrival("running_late", "party-1");

    expect(put).toHaveBeenCalledWith("/public/guest/arrival", { status: "running_late" }, {
      headers: { "X-Event-Slug": "party-1" },
    });
  });

  it("can answer 'I can no longer attend' (attending: false)", async () => {
    post.mockResolvedValue({ guest: { ...guest, rsvpStatus: "not_going" } });

    const updated = await reconfirmGuest(false, "party-1");

    expect(post).toHaveBeenCalledWith("/public/guest/reconfirm", { attending: false }, {
      headers: { "X-Event-Slug": "party-1" },
    });
    expect(updated.rsvpStatus).toBe("not_going");
  });
});

describe("guest access with a ticket", () => {
  it("asks for a code with the reference alone, then trades reference and code for the guest", async () => {
    post.mockResolvedValueOnce({ message: "ok" }).mockResolvedValueOnce({ guest: { ...guest, hasTicket: true } });

    await requestTicketAccessCode("owambe", "7K2P9-XQ4M3");
    const inside = await verifyTicketAccessCode("owambe", "7K2P9-XQ4M3", "123456");

    expect(post).toHaveBeenNthCalledWith(1, "/public/events/owambe/guest-access/ticket/request-code", {
      reference: "7K2P9-XQ4M3",
    });
    expect(post).toHaveBeenNthCalledWith(2, "/public/events/owambe/guest-access/ticket/verify", {
      reference: "7K2P9-XQ4M3",
      code: "123456",
    });
    expect(inside.hasTicket).toBe(true);
  });
});
