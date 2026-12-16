import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CrossEventAnalytics, EventAnalytics } from "@/lib/api/analytics";

import AnalyticsTotals from "./AnalyticsTotals";
import { presetRange, sortEvents } from "./compare";
import { NoEvents } from "./CrossEventAnalyticsPage";
import EventComparison from "./EventComparison";

const event = (id: string, patch: Partial<EventAnalytics> = {}): EventAnalytics => ({
  id,
  name: `Event ${id}`,
  date: "2026-12-20",
  status: "published",
  archived: false,
  sellsTickets: false,
  pageViews: 0,
  invitedGuests: 0,
  attendingRsvps: 0,
  declinedRsvps: 0,
  checkedInPeople: 0,
  ticketsSold: 0,
  ticketRevenueKobo: 0,
  ...patch,
});

const empty: CrossEventAnalytics = {
  filter: { from: null, to: null },
  currency: "NGN",
  totals: {
    events: 0, published: 0, drafts: 0, cancelled: 0, pageViews: 0, invitedGuests: 0, attendingRsvps: 0,
    declinedRsvps: 0, checkedInPeople: 0, ticketsSold: 0, ticketRevenueKobo: 0,
  },
  events: [],
};

const compare = (events: EventAnalytics[], sort: "date" | "pageViews" = "date") =>
  renderToStaticMarkup(createElement(EventComparison, { events, sort, onSort: () => {} }));

describe("comparing events", () => {
  const a = event("a", { date: "2026-12-01", pageViews: 5 });
  const b = event("b", { date: "2026-12-24", pageViews: 90 });
  const undated = event("c", { date: null, pageViews: 40, status: "draft" });

  it("sorts by date with undated events last, or by a figure with the highest first", () => {
    expect(sortEvents([undated, a, b], "date").map((e) => e.id)).toEqual(["b", "a", "c"]);
    expect(sortEvents([undated, a, b], "pageViews").map((e) => e.id)).toEqual(["b", "c", "a"]);
  });

  it("shows ticket columns only when an event sells tickets, and a dash for the free ones", () => {
    expect(compare([a, b])).not.toContain("Ticket revenue");
    const html = compare([a, event("t", { sellsTickets: true, ticketsSold: 3, ticketRevenueKobo: 1_500_000 })]);
    expect(html).toContain("Ticket revenue");
    expect(html).toContain("₦15,000");
    expect(html).toContain("–");
  });

  it("names the status and a missing date in words", () => {
    const html = compare([undated]);
    expect(html).toContain("Draft");
    expect(html).toContain("No date yet");
  });
});

describe("empty analytics", () => {
  it("renders zeros, an empty comparison and the empty state without failing", () => {
    const totals = renderToStaticMarkup(createElement(AnalyticsTotals, { data: empty }));
    expect(totals).toContain("Published");
    expect(totals).not.toContain("NaN");
    expect(totals).not.toContain("Ticket revenue");
    expect(compare([], "pageViews")).not.toContain("Infinity");
  });

  it("tells no events from no events in these dates", () => {
    const say = (filtered: boolean) => renderToStaticMarkup(createElement(NoEvents, { filtered, onClear: () => {} }));
    expect(say(false)).toContain("No events yet");
    expect(say(true)).toContain("No events in these dates");
  });
});

describe("date presets", () => {
  const today = new Date(2026, 0, 1, 12);

  it("puts today in Upcoming and ends Past events yesterday", () => {
    expect(presetRange("Upcoming", today)).toEqual({ from: "2026-01-01" });
    expect(presetRange("Past events", today)).toEqual({ to: "2025-12-31" });
  });

  it("covers the whole year, or everything", () => {
    expect(presetRange("This year", today)).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(presetRange("All dates", today)).toEqual({});
  });
});
