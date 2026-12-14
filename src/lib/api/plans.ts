import { http } from "@/lib/http/client";

export type PlanId = "free" | "plus" | "pro";
export type PaidPlanId = Exclude<PlanId, "free">;
export type PlanFeature = "enhanced_memories_gallery" | "bulk_memories_downloads" | "exportable_reports";

/** `GET /plans`: one entry per plan. Prices and limits come from the API, never from here. */
export type PlanCatalogEntry = {
  id: PlanId;
  name: string;
  monthlyPriceKobo: number;
  monthlyEvents: number;
  memoriesPhotosPerEvent: number;
  /** People each new event holds before extra seats are bought. Optional: older API versions don't send it. */
  peoplePerEvent?: number;
  features: Record<PlanFeature, boolean>;
};

/**
 * `GET /plans/me`. Three counts that are never combined: events created this
 * period (`events`), Memories photos per new event, and Moments (no quota).
 */
export type PlanSummary = {
  plan: PlanId;
  /** `expired`: back on Free after a paid month ran out. `granted`: set by Arvent, no end date. */
  status: "free" | "active" | "granted" | "expired";
  period: { start: string | null; end: string | null; granted: boolean } | null;
  /** A month already paid for that starts when the current one ends (a renewal or a downgrade). */
  queued: { plan: PlanId; start: string | null; end: string | null } | null;
  expired: { plan: PlanId; endedAt: string } | null;
  events: { used: number; limit: number; remaining: number; periodStart: string; resetsAt: string };
  memoriesPhotosPerNewEvent: number;
  /** Optional: older API versions don't send it. */
  peoplePerNewEvent?: number;
  /** Largest Memories storage this organiser may choose for one new event. */
  memoriesStorageBytes: number;
  moments: { count: number };
  features: Record<PlanFeature, boolean>;
  monthlyPriceKobo: number;
  memoriesPacks: { code: string; photos: number; priceKobo: number }[];
};

export type PlanPurchase = {
  id: string;
  plan: PaidPlanId;
  kind: "new" | "renewal" | "upgrade" | "downgrade" | null;
  status: "pending" | "fulfilled" | "cancelled";
  priceKobo: number;
  appliedPeriodStart: string | null;
  appliedPeriodEnd: string | null;
  createdAt: string;
  fulfilledAt: string | null;
};

export function getMyPlan() {
  return http.get<PlanSummary>("/plans/me");
}

export function getPlanCatalog() {
  return http.get<{ plans: PlanCatalogEntry[] }>("/plans");
}

/** One month of Plus or Pro. The API decides when it starts; Paystack takes the payment. */
export function startPlanCheckout(plan: PaidPlanId) {
  return http.post<{ purchase: PlanPurchase; authorizationUrl: string; paymentReference: string }>(
    "/plans/checkout",
    { plan },
  );
}

/** After Paystack sends the organiser back: re-verifies a pending payment. */
export function getPlanPurchase(id: string) {
  return http.get<{ purchase: PlanPurchase }>(`/plans/purchases/${id}`);
}
