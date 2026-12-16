import type { PlanFeature } from "@/lib/api/plans";

/** "10 January 2027" in the reader's locale-neutral house style. */
export const longDay = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

/** What every plan includes; the API decides the plan-specific rows. */
export const INCLUDED_EVERYWHERE = [
  "In-person, online and hybrid events",
  "30 guest seats with every event",
  "Free RSVP and paid tickets",
  "A shared Memories gallery",
  "Guest management, reconfirmation and arrival updates",
  "Guest check-in",
  "Event insights",
] as const;

/** Why no plan mentions guests: capacity is bought for one event, on any plan. */
export const CAPACITY_NOTE =
  "Guest capacity is separate from your plan. Every event includes 30 seats, and you can raise one event to 50, 100 or any bigger number with a one-off payment, on any plan.";

/** One line under the plans: what the feature is, where it isn't obvious from its name. */
export const CUSTOMISABLE_MEMORIES_NOTE =
  "Customisable Memories lets you choose how an event’s gallery looks: its layout, title, opening photo and a message to your guests.";

export const FEATURE_LABEL: Record<PlanFeature, string> = {
  customisable_memories: "Customisable Memories",
  bulk_memories_downloads: "Download all Memories at once",
  exportable_reports: "Exportable reports",
};
