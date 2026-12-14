"use client";

import SectionHeader from "@/components/ui/SectionHeader";
import { type AdminOverview } from "@/lib/api/admin";
import { type Tab } from "./kit";

export function Overview({
  data,
  go,
}: {
  data: AdminOverview["needsAttention"];
  go: (tab: Tab) => void;
}) {
  const items: [string, number, Tab][] = [
    ["Open chargebacks", data.disputesOpen ?? 0, "disputes"],
    ["Chargeback results to confirm", data.disputesToReview ?? 0, "disputes"],
    ["Lost purchases to decide", data.entitlementsToDecide ?? 0, "disputes"],
    ["Paid, but nothing given", data.paidNotApplied ?? 0, "payments"],
    ["Payments with the wrong amount", data.paymentMismatches ?? 0, "payments"],
    ["Refunds needing bank details", data.refundsNeedAttention ?? 0, "refunds"],
    ["Payout changes to review", data.payoutChangesToReview, "payouts"],
    ["Orders in manual review", data.ordersInManualReview, "orders"],
    ["Orders refund pending", data.ordersRefundPending, "orders"],
    ["Refunds pending", data.refundsPending, "refunds"],
    [
      "Duplicate payments to refund",
      data.duplicatePaymentsToRefund,
      "payments",
    ],
    [
      "Payments pending over an hour",
      data.paymentsPendingOverAnHour,
      "payments",
    ],
    ["Failed webhooks", data.failedWebhooks, "webhooks"],
    ["Unmatched webhooks", data.unmatchedWebhooks, "webhooks"],
  ];
  return (
    <section>
      <SectionHeader title="Needs attention" />
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([text, count, tab]) => (
          <li key={text}>
            <button
              type="button"
              onClick={() => go(tab)}
              className="w-full rounded-panel border border-border bg-surface p-4 text-left transition-colors hover:border-foreground"
            >
              <span className="block text-xs font-semibold text-muted-foreground">
                {text}
              </span>
              <span
                className={`mt-1 block font-display text-2xl font-bold tabular-nums ${count ? "text-destructive" : ""}`}
              >
                {count}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Funnel({
  data,
}: {
  data: NonNullable<AdminOverview["funnel"]>;
}) {
  const items: [string, number][] = [
    ["Sign-ups", data.registrations],
    ["Emails verified", data.emailVerified],
    ["Events created", data.eventsCreated],
    ["Events published", data.eventsPublished],
    ["RSVPs", data.rsvps],
    ["Reconfirmed", data.reconfirmed],
    ["Check-ins", data.checkIns],
    ["Memories uploads", data.memoriesUploads],
    ["Ticket orders started", data.ordersCreated],
    ["Ticket orders paid", data.ordersPaid],
    ["Orders abandoned", data.ordersAbandoned],
    ["Seat and photo purchases", data.usagePurchases],
  ];
  return (
    <section className="mt-10">
      <SectionHeader
        title="Last 30 days"
        description="Product activity, counted from Arvent’s own records."
      />
      <dl className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map(([label, n]) => (
          <div
            key={label}
            className="rounded-panel border border-border bg-surface p-4"
          >
            <dt className="text-xs font-semibold text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums">
              {n}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
