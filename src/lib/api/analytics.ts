import { http } from "@/lib/http/client";
import type { EventStatus } from "@/lib/types/event";

/** What is counted for one event and added up across them. */
export type EventFigures = {
  pageViews: number;
  /** On the guest list: RSVPs and guests the host added. Ticket holders count as tickets. */
  invitedGuests: number;
  attendingRsvps: number;
  declinedRsvps: number;
  /** Everyone let in at the gate, plus-ones and ticket holders included. */
  checkedInPeople: number;
  ticketsSold: number;
  /** Ticket prices paid, less refunds and lost chargebacks. */
  ticketRevenueKobo: number;
};

export type EventAnalytics = EventFigures & {
  id: string;
  name: string;
  /** The event's own calendar date, `YYYY-MM-DD`; `null` until it is set. */
  date: string | null;
  status: EventStatus;
  archived: boolean;
  sellsTickets: boolean;
};

export type CrossEventAnalytics = {
  filter: { from: string | null; to: string | null };
  currency: string;
  totals: EventFigures & { events: number; published: number; drafts: number; cancelled: number };
  events: EventAnalytics[];
};

/** Both ends are optional and included; they filter by the date of the event. */
export type AnalyticsRange = { from?: string; to?: string };

/** The signed-in organiser's own events only; the API decides whose they are. */
export function getCrossEventAnalytics({ from, to }: AnalyticsRange = {}) {
  const search = new URLSearchParams();
  if (from) search.set("from", from);
  if (to) search.set("to", to);
  const query = search.toString();

  return http.get<CrossEventAnalytics>(`/analytics/events${query ? `?${query}` : ""}`);
}
