"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import Button from "@/components/ui/Button";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { Spinner } from "@/components/ui/Spinner";
import { usage } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

import { usageKey } from "./UsageCard";

/** About 90 seconds of checks; the webhook still applies a later payment. */
const MAX_CHECKS = 36;

/**
 * Where Paystack sends the organiser back. Coming back is not proof of
 * payment: the API re-verifies with Paystack on each read, and the seats or
 * photos appear only once it says `fulfilled`.
 */
export default function PurchaseComplete() {
  const { id } = useParams<{ id: string }>();
  const purchaseId = useSearchParams().get("purchase") ?? "";
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["usage-complete", purchaseId],
    queryFn: () => usage.purchase(String(id), purchaseId),
    enabled: !!purchaseId,
    refetchInterval: (q) => {
      const status = q.state.data?.purchase.status;
      if (status && status !== "pending") return false;
      return q.state.dataUpdateCount >= MAX_CHECKS ? false : 2500;
    },
  });

  const purchase = query.data?.purchase;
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

  if (query.error) {
    return (
      <NoticeScreen
        title="We couldn’t check this payment"
        description={describeError(query.error, "Try again in a moment.")}
        actions={back}
      />
    );
  }

  if (done && purchase) {
    const what =
      purchase.type === "additional_capacity"
        ? `Your event now holds ${purchase.targetCapacity ?? "more"} people.`
        : `${purchase.quantity} photos were added to this event’s Memories.`;
    return <NoticeScreen eyebrow="Payment confirmed" title="All set" description={what} actions={back} />;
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
