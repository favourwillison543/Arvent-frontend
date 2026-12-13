"use client";

import { Spinner } from "@/components/ui/Spinner";
import { usePlanPurchase } from "@/hooks/usePlan";
import { describeError } from "@/lib/http/errorMessage";

import { longDay } from "./format";

const NAME = { plus: "Plus", pro: "Pro" } as const;

/**
 * Shown after Paystack sends the organiser back. Returning is not proof of
 * payment: the API re-verifies, and the plan changes only once it says so.
 */
export default function PurchaseNotice({ purchaseId }: { purchaseId: string }) {
  const { purchase, error, gaveUp } = usePlanPurchase(purchaseId);

  let body: React.ReactNode;
  if (error) {
    body = `${describeError(error, "We couldn’t check this payment.")} If you paid, your plan updates automatically, so there’s no need to pay again.`;
  } else if (!gaveUp && (!purchase || purchase.status === "pending")) {
    body = (
      <span className="inline-flex items-center gap-2">
        <Spinner className="size-4" /> Confirming your payment…
      </span>
    );
  } else if (purchase?.status === "fulfilled") {
    const starts =
      purchase.kind === "renewal" || purchase.kind === "downgrade"
        ? `It starts on ${longDay(purchase.appliedPeriodStart)}.`
        : `It runs until ${longDay(purchase.appliedPeriodEnd)}.`;
    body = `Payment successful: ${NAME[purchase.plan]} is paid for. ${starts} A receipt is on its way to your email.`;
  } else if (purchase?.status === "cancelled") {
    body = "This checkout was replaced by a newer one. If you were charged, it will still be applied.";
  } else {
    body = "We haven’t received confirmation yet. If you paid, your plan updates automatically within a few minutes.";
  }

  return (
    <div role="status" aria-live="polite" className="rounded-sheet border border-border bg-surface px-5 py-4 text-sm">
      {body}
    </div>
  );
}
