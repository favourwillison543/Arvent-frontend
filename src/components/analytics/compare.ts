import type { AnalyticsRange, EventAnalytics, EventFigures } from "@/lib/api/analytics";

export type SortKey = "date" | keyof EventFigures;

/** The comparison's columns, in reading order: reach, answers, attendance, sales. */
export const COLUMNS: { key: keyof EventFigures; label: string; money?: boolean; tickets?: boolean }[] = [
  { key: "pageViews", label: "Invitation views" },
  { key: "invitedGuests", label: "Invited" },
  { key: "attendingRsvps", label: "Attending" },
  { key: "declinedRsvps", label: "Declined" },
  { key: "checkedInPeople", label: "Checked in" },
  { key: "ticketsSold", label: "Tickets sold", tickets: true },
  { key: "ticketRevenueKobo", label: "Ticket revenue", money: true, tickets: true },
];

/** Highest first (latest first for dates). Events without a date go last; ties keep the API's order. */
export function sortEvents(events: EventAnalytics[], key: SortKey): EventAnalytics[] {
  return [...events].sort((a, b) =>
    key === "date" ? (b.date ?? "").localeCompare(a.date ?? "") : b[key] - a[key],
  );
}

/** `YYYY-MM-DD` on the reader's own calendar. */
export function isoDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const PRESETS = ["All dates", "Upcoming", "Past events", "This year"] as const;
export type Preset = (typeof PRESETS)[number];

/** Today counts as upcoming, so Upcoming and Past never show the same event. */
export function presetRange(preset: Preset, today = new Date()): AnalyticsRange {
  switch (preset) {
    case "Upcoming":
      return { from: isoDay(today) };
    case "Past events":
      return { to: isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)) };
    case "This year":
      return { from: `${today.getFullYear()}-01-01`, to: `${today.getFullYear()}-12-31` };
    default:
      return {};
  }
}

export const sameRange = (a: AnalyticsRange, b: AnalyticsRange) => a.from === b.from && a.to === b.to;
