"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { loadPending } from "@/components/tickets/pendingTypes";
import Button from "@/components/ui/Button";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { Spinner } from "@/components/ui/Spinner";
import { usePaymentCheck } from "@/hooks/usePaymentCheck";
import { usage } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

import { usageKey } from "./UsageCard";

/**
 * Where Paystack sends the organiser back. Coming back is not proof of
 * payment: the API re-verifies with Paystack on each read, and the seats or
 * photos appear only once it says `fulfilled`.
 */
export default function PurchaseComplete() {
  const { id } = useParams<{ id: string }>();
  const purchaseId = useSearchParams().get("purchase") ?? "";
  const queryClient = useQueryClient();

  const check = usePaymentCheck({
    queryKey: ["usage-complete", purchaseId],
    queryFn: () => usage.purchase(String(id), purchaseId),
    enabled: !!purchaseId,
    settled: (d) => d.purchase.status !== "pending",
  });

  const purchase = check.data?.purchase;
  const done = purchase?.status === "fulfilled";

  useEffect(() => {
    if (done) void queryClient.invalidateQueries({ queryKey: usageKey(String(id)) });
  }, [done, id, queryClient]);

  const back = (
    <Button href={`/events/${id}`}>Back to event</Button>
  );

  if (!purchaseId) {
    return <NoticeScreen title="Nothing to confirm" description="This link has no purchase in it." actions={back} />;
  }

  if (check.refused) {
    return (
      <NoticeScreen
        title="We couldn’t check this payment"
        description={`${describeError(check.refused, "Try again in a moment.")} If you paid, it’s added to your event automatically, so there’s no need to pay again.`}
        actions={back}
      />
    );
  }

  if (done && purchase) {
    // The Tickets tab adds the ticket types these seats were bought for.
    const finish = loadPending(String(id)).length ? (
      <Button href={`/events/${id}/tickets`}>Finish your tickets</Button>
    ) : (
      back
    );
    const what =
      purchase.type === "additional_capacity"
        ? `Your event now holds up to ${purchase.targetCapacity ?? "more"} people.`
        : `${purchase.quantity} photos were added to this event’s Memories.`;
    return <NoticeScreen eyebrow="All set" title="Payment successful" description={what} actions={finish} />;
  }

  if (purchase?.status === "cancelled") {
    return (
      <NoticeScreen
        title="This purchase was replaced"
        description="A newer purchase took its place. If you were charged, it will still be applied."
        actions={back}
      />
    );
  }

  if (check.gaveUp) {
    return (
      <NoticeScreen
        title="Your payment is taking longer to confirm"
        description="If you paid, it’s added to your event automatically once Paystack confirms it, so there’s no need to pay again."
        actions={
          <>
            <Button onClick={check.checkAgain}>Check again</Button>
            {back}
          </>
        }
      />
    );
  }

  return (
    <NoticeScreen
      eyebrow="Confirming payment"
      title={
        <span className="inline-flex items-center gap-3">
          <Spinner /> Confirming your payment
        </span>
      }
      description="This usually takes a few seconds. If you closed the payment page without paying, nothing was charged and nothing changes."
      actions={back}
    />
  );
}
