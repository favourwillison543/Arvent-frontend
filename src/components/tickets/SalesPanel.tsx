"use client";

import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import { Collapsible } from "@/components/ui/Collapsible";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import Input from "@/components/ui/Input";
import SectionHeader from "@/components/ui/SectionHeader";
import Select from "@/components/ui/Select";
import { SkeletonRows } from "@/components/ui/Skeleton";
import {
  naira,
  ticketing,
  type OrderRow,
  type OrderStatus,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import { loadError } from "@/lib/http/queryState";

const ORDER_STATUS: Record<OrderStatus, string> = {
  paid: "Paid",
  pending: "Awaiting payment",
  expired: "Expired",
  cancelled: "Cancelled",
  manual_review: "Needs review",
  refund_pending: "Refund pending",
  refunded: "Refunded",
};

/**
 * Sales for a paid event (spec §14.3). Gross sales are the buyers' money, not
 * Arvent's or a balance: Paystack settles the organiser's share to their bank.
 * Estimated and confirmed proceeds are labelled as such.
 */
export default function SalesPanel({ eventId }: { eventId: string }) {
  const sales = useQuery({
    queryKey: ["sales", eventId],
    queryFn: () => ticketing.sales(eventId),
  });
  const s = sales.data;

  return (
    <>
      <section>
        <SectionHeader
          title="Sales"
          description={s?.settlementNote ?? "Ticket sales for this event."}
        />
        {sales.isLoading ? (
          <SkeletonRows count={2} className="mt-4" />
        ) : loadError(sales) || !s ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {describeError(sales.error, "We couldn’t load sales.")}
          </p>
        ) : (
          <>
            <dl className="mt-4 grid gap-x-8 gap-y-5 rounded-panel border border-border bg-surface p-5 sm:grid-cols-2 xl:grid-cols-4">
              <Figure
                label="Ticket sales"
                value={naira(s.grossSalesKobo)}
              />
              <Figure
                label="You receive (est.)"
                value={naira(s.estimatedProceedsKobo)}
                note="After fees and refunds"
              />
              <Figure
                label="Confirmed"
                value={naira(s.confirmedProceedsKobo)}
                note={`${s.paymentsWithConfirmedSplit} of ${s.paymentsVerified} payments`}
              />
              <Figure
                label="Refunded"
                value={naira(s.refundedKobo)}
                note={`${s.refundsCount} ${s.refundsCount === 1 ? "refund" : "refunds"}`}
              />
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              {s.orders.paid} paid · {s.orders.pending} awaiting payment ·{" "}
              {s.orders.expired} expired
              {s.orders.manualReview
                ? ` · ${s.orders.manualReview} need review`
                : ""}
              {s.orders.refunded ? ` · ${s.orders.refunded} refunded` : ""}
            </p>
          </>
        )}
      </section>

      <OrdersList eventId={eventId} />
    </>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-display text-xl font-bold tabular-nums">
        {value}
      </dd>
      {note && (
        <dd className="mt-0.5 text-2xs text-muted-foreground">{note}</dd>
      )}
    </div>
  );
}

const boughtOn = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function OrdersList({ eventId }: { eventId: string }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [resending, setResending] = useState("");

  const orders = useInfiniteQuery({
    queryKey: ["orders", eventId, q, status],
    queryFn: ({ pageParam }) =>
      ticketing.orders(eventId, {
        q: q.trim() || undefined,
        status: status || undefined,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const resend = async (order: OrderRow) => {
    setResending(order.id);
    try {
      const { resendsLeft } = await ticketing.resendTickets(eventId, order.id);
      toast.success(
        `Tickets sent to ${order.purchaserEmail}. ${resendsLeft} resends left.`,
      );
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t resend the tickets."));
    } finally {
      setResending("");
    }
  };

  return (
    <Collapsible
      title="Orders"
      defaultOpen
      description="Who bought, and resend their tickets. Contact details are for running this event only."
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Search orders"
          placeholder="Search name, email or reference"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select
          aria-label="Order status"
          wrapperClassName="sm:w-56"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | "")}
        >
          <option value="">All orders</option>
          {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((key) => (
            <option key={key} value={key}>
              {ORDER_STATUS[key]}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-4">
        <QueryTable
          label="Orders"
          list={orders}
          empty={q.trim() || status ? "No orders match." : "No orders yet."}
          columns={[
            { header: "Buyer", wrap: true, cell: (o) => <>{o.purchaserName}<Sub>{o.purchaserEmail}</Sub></> },
            { header: "Order", cell: (o) => <>{o.reference}<Sub>{boughtOn(o.createdAt)}</Sub></> },
            { header: "Tickets", numeric: true, cell: (o) => o.tickets },
            { header: "Amount", numeric: true, cell: (o) => naira(o.subtotalKobo) },
            {
              header: "Status",
              wrap: true,
              cell: (o) => (
                <>
                  {ORDER_STATUS[o.status]}
                  {o.manualReviewReason && (
                    <span className="block text-xs text-destructive">{o.manualReviewReason}</span>
                  )}
                </>
              ),
            },
          ]}
          actions={(o) =>
            o.status === "paid" ? (
              <Button size="sm" variant="ghost" disabled={resending === o.id} onClick={() => void resend(o)}>
                {resending === o.id ? "Sending…" : "Resend tickets"}
              </Button>
            ) : null
          }
        />
      </div>
    </Collapsible>
  );
}
