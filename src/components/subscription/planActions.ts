import type { PlanId, PlanSummary } from "@/lib/api/plans";

const ORDER: PlanId[] = ["free", "plus", "pro"];
const rank = (p: PlanId) => ORDER.indexOf(p);

export type PlanAction =
  | { kind: "current" }
  /** Paying starts this plan now, for one month. */
  | { kind: "start" | "upgrade" }
  /** Paying queues this plan to start when the current month ends. */
  | { kind: "renew" | "downgrade" }
  /** Free can't be bought: you move to it by not renewing. */
  | { kind: "free-later"; endsAt: string | null }
  | { kind: "unavailable"; reason: string };

/**
 * What choosing `target` would do for this organiser. It mirrors the API's
 * rules only to explain them before payment; the API decides and enforces.
 */
export function planAction(summary: PlanSummary, target: PlanId): PlanAction {
  const current = summary.plan;
  if (target === current && (current === "free" || summary.period?.granted)) return { kind: "current" };
  if (summary.period?.granted) {
    return { kind: "unavailable", reason: "Your plan was set up by Arvent. Contact support to change it." };
  }
  if (target === "free") return { kind: "free-later", endsAt: summary.period?.end ?? null };
  if (current === "free") return { kind: "start" };
  if (rank(target) > rank(current)) return { kind: "upgrade" };
  if (summary.queued) {
    return { kind: "unavailable", reason: "Your next month is already paid for. You can choose again once it starts." };
  }
  return { kind: target === current ? "renew" : "downgrade" };
}

export const ACTION_LABEL: Record<PlanAction["kind"], string> = {
  current: "Current plan",
  start: "Choose",
  upgrade: "Upgrade",
  renew: "Renew for a month",
  downgrade: "Switch next month",
  "free-later": "Don’t renew",
  unavailable: "Unavailable",
};
