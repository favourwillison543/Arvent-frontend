"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import Button from "@/components/ui/Button";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { Spinner } from "@/components/ui/Spinner";
import ThemeShell from "@/components/create-event/ThemeShell";
import { passDraft } from "@/components/guest-pass/passDraft";
import type { PassStyle } from "@/lib/types/event";
import TicketCard from "./TicketCard";
import { getPublicEvent } from "@/lib/api/public";
import {
  checkout,
  naira,
  onlineAccess,
  type TicketOrder,
} from "@/lib/api/billing";
import JoinOnlineCard from "@/components/online/JoinOnlineCard";
import { describeError } from "@/lib/http/errorMessage";

/** About 90 seconds of checks after Paystack; the webhook still applies a later payment. */
const MAX_CHECKS = 36;
const SETTLED = new Set([
  "paid",
  "expired",
  "cancelled",
  "manual_review",
  "refund_pending",
  "refunded",
]);

const TICKET_STATUS: Record<TicketOrder["tickets"][number]["status"], string> =
  {
    active: "Valid",
    refund_pending: "Valid",
    disputed: "On hold",
    refunded: "Refunded",
    cancelled: "Cancelled",
  };

/**
 * A buyer's order: opened from the emailed link (`/orders/REF#token=…`, the
 * token is traded for the order cookie) or after Paystack (`/complete`, which
 * keeps re-verifying until the payment settles). Tickets are drawn in the
 * event's pass theme.
 */
export default function OrderPage({
  completing = false,
}: {
  completing?: boolean;
}) {
  const { ref } = useParams<{ ref: string }>();
  const orderRef = decodeURIComponent(String(ref));
  const [session, setSession] = useState<"pending" | "ready" | "failed">(
    "pending",
  );

  // Emailed links carry the token in the fragment, which never reaches a server.
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );
    if (!token) {
      queueMicrotask(() => setSession("ready"));
      return;
    }
    checkout.session(orderRef, token).then(
      () => {
        window.history.replaceState(null, "", window.location.pathname);
        setSession("ready");
      },
      () => setSession("failed"),
    );
  }, [orderRef]);

  const order = useQuery({
    queryKey: ["order", orderRef, completing],
    queryFn: () =>
      completing ? checkout.status(orderRef) : checkout.order(orderRef),
    enabled: session === "ready",
    refetchInterval: (q) => {
      if (!completing) return false;
      const status = q.state.data?.order.status;
      if (status && SETTLED.has(status)) return false;
      return q.state.dataUpdateCount >= MAX_CHECKS ? false : 2500;
    },
  });

  const data = order.data?.order;
  const event = useQuery({
    queryKey: ["public-event", data?.event.slug],
    queryFn: () => getPublicEvent(data!.event.slug),
    enabled: !!data?.event.slug,
  });
  const draft = useMemo(
    () => (event.data ? passDraft(event.data) : null),
    [event.data],
  );

  if (session === "failed") {
    return (
      <NoticeScreen
        title="This link has expired"
        description="Ask for a fresh link to your tickets from the event page (Lost your tickets?)."
        actions={<Button href="/">Back to Arvent</Button>}
      />
    );
  }

  if (order.error) {
    return (
      <NoticeScreen
        title="We couldn’t open this order"
        description={describeError(
          order.error,
          "Open the link from your ticket email, or ask for a new one.",
        )}
        actions={<Button href="/">Back to Arvent</Button>}
      />
    );
  }

  if (!data || (data.event.slug && event.isLoading)) return <LoadingScreen />;

  const body = (
    <OrderBody
      order={data}
      completing={completing}
      passStyle={event.data?.passStyle ?? null}
      image={event.data?.imageUrl ?? null}
    />
  );
  return draft ? <ThemeShell draft={draft}>{body}</ThemeShell> : body;
}

function OrderBody({
  order,
  completing,
  passStyle,
  image,
}: {
  order: TicketOrder;
  completing: boolean;
  passStyle: PassStyle | null;
  image: string | null;
}) {
  const back = (
    <Button href={`/e/${order.event.slug}`}>Back to the event</Button>
  );
  const where =
    order.event.format === "online"
      ? `Online${order.event.onlinePlatform ? ` · ${order.event.onlinePlatform.replace(/_/g, " ")}` : ""}`
      : [order.event.venueName, order.event.location]
          .filter(Boolean)
          .join(" — ");

  if (order.status === "pending") {
    return completing ? (
      <NoticeScreen
        eyebrow="Confirming payment"
        title={
          <span className="inline-flex items-center gap-3">
            <Spinner /> Confirming your payment
          </span>
        }
        description="This usually takes a few seconds. If you closed the payment page without paying, nothing was charged."
        actions={back}
      />
    ) : (
      <NoticeScreen
        title="Payment not finished"
        description={`Order ${order.reference} is held until it expires. Go back to the event to try again.`}
        actions={back}
      />
    );
  }

  if (order.status === "expired" || order.status === "cancelled") {
    return (
      <NoticeScreen
        title={
          order.status === "expired"
            ? "This order expired"
            : "This order was cancelled"
        }
        description="No tickets were issued. If you were charged, Arvent will refund you."
        actions={back}
      />
    );
  }

  if (order.status === "manual_review") {
    return (
      <NoticeScreen
        title="We’re looking into this order"
        description="Your payment came through after the tickets sold out. Arvent will email you about a refund."
        actions={back}
      />
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 pb-12 pt-10 sm:px-8">
      <header>
        <p className="ev-rsvp-label ev-muted">Order {order.reference}</p>
        <h1 className="mt-1 font-display text-2xl font-bold">
          {order.event.name}
        </h1>
        <p className="ev-muted mt-1 text-sm">
          {[order.event.when, where].filter(Boolean).join(" · ")}
        </p>
        <p className="ev-muted mt-1 text-xs">
          {naira(order.totalKobo)} · sent to {order.purchaser.email}
        </p>
      </header>

      {order.status === "refund_pending" && (
        <p role="status" className="ev-panel rounded-[var(--ev-r-md)] p-4 text-sm">
          Your refund is on its way. Your tickets stay valid until it is complete.
        </p>
      )}
      {order.tickets.some((t) => t.status === "disputed") && (
        <p role="status" className="ev-panel rounded-[var(--ev-r-md)] p-4 text-sm">
          Your bank is disputing this payment, so these tickets can’t be used until that is settled.
        </p>
      )}

      <ul className="space-y-4">
        {order.tickets.map((ticket) => (
          <li key={ticket.reference}>
            <TicketCard
              eventName={order.event.name}
              when={order.event.when ?? undefined}
              typeName={ticket.ticketType ?? "Ticket"}
              holderName={ticket.holderName}
              reference={ticket.reference}
              status={ticket.checkedIn ? "Checked in" : TICKET_STATUS[ticket.status]}
              image={image}
              style={passStyle}
            />
          </li>
        ))}
      </ul>

      {order.event.format !== "in_person" && (
        <JoinOnlineCard
          queryKey={["online-access", "order", order.reference]}
          load={() => onlineAccess.order(order.reference)}
          join={() =>
            onlineAccess.orderJoin(order.reference, order.tickets[0]?.reference)
          }
        />
      )}

      <p className="ev-faint text-xs leading-relaxed">
        Show each person’s reference at the door. Keep this link private: anyone
        with it can see these tickets.
      </p>
      <div>{back}</div>
    </main>
  );
}
