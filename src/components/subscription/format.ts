import type { PlanFeature } from "@/lib/api/plans";

/** "10 January 2027" in the reader's locale-neutral house style. */
export const longDay = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

/** What every plan includes; the API decides the plan-specific rows. */
export const INCLUDED_EVERYWHERE = [
  "In-person, online and hybrid events",
  "Free RSVP and paid tickets",
  "Guest management, reconfirmation and arrival updates",
  "Guest check-in",
  "Event insights",
] as const;

export const FEATURE_LABEL: Record<PlanFeature, string> = {
  enhanced_memories_gallery: "Enhanced Memories gallery",
  bulk_memories_downloads: "Download all Memories at once",
  exportable_reports: "Exportable reports",
};
