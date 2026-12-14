"use client";

import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { naira } from "@/lib/api/billing";
import type { PlanCatalogEntry, PlanSummary } from "@/lib/api/plans";

import { longDay } from "./format";
import type { PlanAction } from "./planActions";

/** "100 people and 100 Memories photos", from the plan itself. */
const perEvent = (plan: PlanCatalogEntry) =>
  `${plan.peoplePerEvent !== undefined ? `${plan.peoplePerEvent} people and ` : ""}${plan.memoriesPhotosPerEvent} Memories photos`;

function explain(plan: PlanCatalogEntry, action: PlanAction, summary: PlanSummary): string[] {
  const allowance = `${plan.monthlyEvents} new events a month, with ${perEvent(plan)} for each event you create on it.`;
  const kept = "Your existing events, Moments and Memories stay exactly as they are.";
  switch (action.kind) {
    case "start":
      return [`${plan.name} starts as soon as the payment is confirmed and runs for one month.`, allowance, "It doesn’t renew automatically. We’ll email you before it ends."];
    case "upgrade":
      return [
        `${plan.name} starts as soon as the payment is confirmed, replacing the rest of your current month. Unused days aren’t refunded.`,
        `You get a fresh allowance: ${allowance}`,
        kept,
      ];
    case "renew":
      return [`One more month of ${plan.name}, starting when your current month ends on ${longDay(summary.period?.end)}.`, kept];
    case "downgrade":
      return [
        `You keep your current plan until ${longDay(summary.period?.end)}. ${plan.name} starts then, for one month.`,
        `From then: ${allowance}`,
        `${kept} Events already created keep the allowance they were created with.`,
      ];
    case "free-later":
      return [
        action.endsAt
          ? `Plans don’t renew automatically, so you’ll move to Free on ${longDay(action.endsAt)} unless you renew.`
          : "Plans don’t renew automatically.",
        `On Free: ${plan.monthlyEvents} new events a month, with ${perEvent(plan)} for each one.`,
        `${kept} Nothing is deleted or switched off.`,
      ];
    default:
      return [];
  }
}

const TITLE: Partial<Record<PlanAction["kind"], string>> = {
  start: "Start",
  upgrade: "Upgrade to",
  renew: "Renew",
  downgrade: "Switch to",
  "free-later": "Moving to",
};

/** Says exactly what happens before anyone pays. Free needs no payment: it's what you move to. */
export default function PlanChangeDialog({
  plan,
  action,
  summary,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  plan: PlanCatalogEntry;
  action: PlanAction;
  summary: PlanSummary;
  busy: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const paid = action.kind !== "free-later";

  return (
    <Modal title={`${TITLE[action.kind] ?? ""} ${plan.name}`.trim()} onClose={onClose}>
      <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
        {explain(plan, action, summary).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>

      {paid && (
        <p className="mt-5 flex items-baseline justify-between border-t border-border pt-4 text-sm">
          <span className="font-semibold">Pay now</span>
          <span className="font-display text-lg font-bold tabular-nums">{naira(plan.monthlyPriceKobo)}</span>
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive-ink">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {paid ? (
          <Button fullWidth onClick={onConfirm} disabled={busy}>
            {busy ? "Opening secure checkout…" : `Pay ${naira(plan.monthlyPriceKobo)}`}
          </Button>
        ) : null}
        <Button fullWidth variant="outline" onClick={onClose} disabled={busy}>
          {paid ? "Cancel" : "Got it"}
        </Button>
      </div>
    </Modal>
  );
}
