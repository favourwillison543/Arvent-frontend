"use client";

import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SectionHeader from "@/components/ui/SectionHeader";
import Select from "@/components/ui/Select";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { fmtDate } from "@/components/create-event/format";
import {
  naira,
  ticketing,
  type OrderRow,
  type OrderStatus,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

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
        ) : sales.error || !s ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {describeError(sales.error, "We couldn’t load sales.")}
          </p>
        ) : (
          <>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <Figure
                label="Gross ticket sales"
                value={naira(s.grossSalesKobo)}
              />
              <Figure
                label={`Arvent’s share (${s.commissionRate})`}
                value={naira(s.commissionKobo)}
                note="Payment processing is paid from this, not from your share"
              />
              <Figure
                label="Your proceeds (estimated)"
                value={naira(s.estimatedProceedsKobo)}
                note="96% of ticket sales, less refunds"
              />
              <Figure
                label="Arvent service charges"
                value={naira(s.buyerChargesKobo)}
                note="₦100 per order, paid by buyers on top of the tickets. Not from your share"
              />
              <Figure
                label="Confirmed proceeds"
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
    <div className="rounded-panel border border-border bg-surface p-4">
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
  const rows: OrderRow[] = orders.data?.pages.flatMap((p) => p.items) ?? [];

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
    <section>
      <SectionHeader
        title="Orders"
        description="Buyers’ contact details are for running this event only."
      />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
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

      {orders.isLoading ? (
        <SkeletonRows count={3} className="mt-4" />
      ) : orders.error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {describeError(orders.error, "We couldn’t load orders.")}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-panel border border-border bg-surface">
          {rows.map((order) => (
            <li
              key={order.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {order.purchaserName} · {order.tickets}{" "}
                  {order.tickets === 1 ? "ticket" : "tickets"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {order.reference} · {order.purchaserEmail} ·{" "}
                  {fmtDate(order.createdAt)}
                </p>
                {order.manualReviewReason && (
                  <p className="text-xs text-destructive">
                    {order.manualReviewReason}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums">
                  {naira(order.totalKobo)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {ORDER_STATUS[order.status]}
                </p>
              </div>
              {order.status === "paid" && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={resending === order.id}
                  onClick={() => void resend(order)}
                >
                  {resending === order.id ? "Sending…" : "Resend tickets"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {orders.hasNextPage && (
        <Button
          className="mt-3"
          variant="ghost"
          size="sm"
          disabled={orders.isFetchingNextPage}
          onClick={() => void orders.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </section>
  );
}
