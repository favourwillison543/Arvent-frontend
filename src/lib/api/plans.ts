import { http } from "@/lib/http/client";

/** `GET /plans/me`: the organiser's plan, its limits (`null` = unlimited) and usage. */
export type PlanSummary = {
  plan: "free" | "premium";
  limits: {
    events: number | null;
    moments: number | null;
    memoriesPhotosPerEvent: number | null;
    /** Largest Memories storage this organiser may choose for one event. */
    memoriesStorageBytes: number;
  };
  usage: { events: number; moments: number };
};

export function getMyPlan() {
  return http.get<PlanSummary>("/plans/me");
}
