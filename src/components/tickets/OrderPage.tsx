"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { Spinner } from "@/components/ui/Spinner";
import ThemeShell from "@/components/create-event/ThemeShell";
import { eventToDraft } from "@/components/create-event/eventToDraft";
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
import { usePaymentCheck } from "@/hooks/usePaymentCheck";
import { useOnReturn } from "@/hooks/useOnReturn";
import { describeError } from "@/lib/http/errorMessage";
import { isAlreadyPaid } from "@/lib/http/errors";
import { ArrivalButtons } from "@/components/invitation/ArrivalUpdate";
import type { ArrivalStatus } from "@/lib/types/guest";
import { TicketRecovery } from "./TicketRecovery";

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

  const opened = useQuery({
    queryKey: ["order", orderRef],
    queryFn: () => checkout.order(orderRef),
    enabled: session === "ready" && !completing,
  });
  const paid = usePaymentCheck({
    queryKey: ["order", orderRef, "payment"],
    queryFn: () => checkout.status(orderRef),
    enabled: session === "ready" && completing,
    settled: (d) => SETTLED.has(d.order.status),
  });

  const data = (completing ? paid.data : opened.data)?.order;
  const event = useQuery({
    queryKey: ["public-event", data?.event.slug],
    queryFn: () => getPublicEvent(data!.event.slug),
    enabled: !!data?.event.slug,
  });
  const draft = useMemo(
    () => (event.data ? eventToDraft(event.data) : null),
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

  if (completing && !data) {
    // Back on another address or browser than the one that bought: the order
    // can't be opened here, but that says nothing about the payment.
    if (paid.refused) return <TicketsByEmail orderRef={orderRef} />;
    return (
      <Confirming gaveUp={paid.gaveUp} checkAgain={paid.checkAgain} />
    );
  }

  if (opened.error && !data) {
    return (
      <NoticeScreen
        title="We couldn’t open this order"
        description={describeError(
          opened.error,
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
      gaveUp={paid.gaveUp}
      checkAgain={paid.checkAgain}
      passStyle={event.data?.passStyle ?? null}
      image={event.data?.imageUrl ?? null}
      themeId={draft?.themeId}
      posterId={draft?.posterId}
      fontId={draft?.fontId}
    />
  );
  return draft ? <ThemeShell draft={draft}>{body}</ThemeShell> : body;
}

/** Paystack sent the buyer back and the payment isn't confirmed yet. */
function Confirming({
  gaveUp,
  checkAgain,
  back,
}: {
  gaveUp: boolean;
  checkAgain: () => void;
  back?: ReactNode;
}) {
  if (gaveUp) {
    return (
      <NoticeScreen
        title="Your payment is taking longer to confirm"
        description="If you paid, there’s no need to pay again. We’ll email your tickets as soon as Paystack confirms it."
        actions={
          <>
            <Button onClick={checkAgain}>Check again</Button>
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
      description="This usually takes a few seconds. If you closed the payment page without paying, nothing was charged."
      actions={back}
    />
  );
}

/** Back to Paystack for an order that is still held. The API checks for an earlier payment first. */
function ContinuePayment({
  order,
  onPaid,
}: {
  order: TicketOrder;
  onPaid: () => void;
}) {
  const [busy, setBusy] = useState(false);
  useOnReturn(() => setBusy(false));

  const pay = async () => {
    setBusy(true);
    try {
      const { authorizationUrl } = await checkout.pay(order.reference);
      window.location.assign(authorizationUrl);
    } catch (cause) {
      if (isAlreadyPaid(cause)) {
        onPaid();
        return;
      }
      toast.error(
        describeError(cause, "We couldn’t open the payment page. Please try again."),
      );
      setBusy(false);
    }
  };

  return (
    <Button disabled={busy} onClick={() => void pay()}>
      {busy ? "Opening secure checkout…" : `Pay ${naira(order.totalKobo)}`}
    </Button>
  );
}

/** The order is private to the browser that bought it, so the tickets go by email. */
function TicketsByEmail({ orderRef }: { orderRef: string }) {
  const [recovering, setRecovering] = useState(false);
  return (
    <>
      <NoticeScreen
        eyebrow={`Order ${orderRef}`}
        title="Check your email for your tickets"
        description="Once your payment is confirmed, we send your tickets to the email you bought with. They can’t be opened in this browser, because the order was started somewhere else. Please don’t pay again."
        actions={
          <>
            <Button onClick={() => setRecovering(true)}>
              Email my tickets again
            </Button>
            <Button href="/" variant="outline">
              Back to Arvent
            </Button>
          </>
        }
      />
      {recovering && <TicketRecovery onClose={() => setRecovering(false)} />}
    </>
  );
}

type Ticket = TicketOrder["tickets"][number];

/** What this kind of ticket cost, before the buyer charge. */
function priceOf(order: TicketOrder, ticket: Ticket) {
  const item = order.items.find((i) => i.ticketType === ticket.ticketType);
  return item ? naira(item.unitPriceKobo) : undefined;
}

/** A valid ticket to a place, not used yet, before the event is over (12 hours' grace, as the API). */
function canSayArrival(order: TicketOrder, ticket: Ticket) {
  const over = order.event.endAt ?? order.event.startAt;
  return (
    ticket.arrivalStatus !== undefined && // an API that doesn't take these yet
    (ticket.status === "active" || ticket.status === "refund_pending") &&
    !ticket.checkedIn &&
    order.event.format !== "online" &&
    order.event.status === "published" &&
    (!over || new Date(over).getTime() + 12 * 3_600_000 > Date.now())
  );
}

/** "On my way" / "running late" for the person named on one ticket. */
function TicketArrival({ orderRef, ticket }: { orderRef: string; ticket: Ticket }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const change = async (status: ArrivalStatus | null) => {
    setBusy(true);
    try {
      const answer = await checkout.arrival(orderRef, ticket.reference, status);
      // Both the emailed link and the page after payment read this order.
      queryClient.setQueriesData({ queryKey: ["order", orderRef] }, answer);
      toast.success(
        status ? "The host can see your update." : "Your update was cleared.",
      );
    } catch (cause) {
      toast.error(
        describeError(cause, "We couldn’t send your update. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="group"
      aria-label={`Arrival update for ${ticket.holderName}`}
      className="ev-panel mt-2 rounded-[var(--ev-r-md)] p-4"
    >
      <ArrivalButtons
        current={ticket.arrivalStatus ?? null}
        busy={busy}
        onChange={change}
      />
    </div>
  );
}

function OrderBody({
  order,
  completing,
  gaveUp,
  checkAgain,
  passStyle,
  image,
  themeId,
  posterId,
  fontId,
}: {
  order: TicketOrder;
  completing: boolean;
  gaveUp: boolean;
  checkAgain: () => void;
  passStyle: PassStyle | null;
  image: string | null;
  themeId?: string;
  posterId?: string;
  fontId?: string;
}) {
  const router = useRouter();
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
    // Paystack said this attempt failed or was left unfinished: waiting won’t help, paying will.
    const unfinished = !completing || order.paymentStatus === "failed" || order.paymentStatus === "abandoned";
    return !unfinished ? (
      <Confirming gaveUp={gaveUp} checkAgain={checkAgain} back={back} />
    ) : (
      <NoticeScreen
        title="Payment not finished"
        description={`Your tickets are still held, and order ${order.reference} has not been paid. If a payment did go through, we’ll spot it before you’re asked to pay again.`}
        actions={
          <>
            <ContinuePayment
              order={order}
              onPaid={() =>
                completing
                  ? checkAgain()
                  : router.push(`/orders/${order.reference}/complete`)
              }
            />
            {back}
          </>
        }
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
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-5 pb-12 pt-10 sm:px-8">
      {completing && order.status === "paid" && (
        <p
          role="status"
          className="ev-panel flex items-center gap-3 rounded-[var(--ev-r-md)] p-4 text-sm font-semibold"
        >
          <CircleCheck aria-hidden className="size-5 shrink-0" />
          Payment successful. {order.tickets.length === 1 ? "Your ticket is" : "Your tickets are"} ready.
        </p>
      )}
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

      <ul className="space-y-8">
        {order.tickets.map((ticket) => (
          <li key={ticket.reference}>
            <TicketCard
              eventName={order.event.name}
              when={order.event.when ?? undefined}
              typeName={ticket.ticketType ?? "Ticket"}
              holderName={ticket.holderName}
              reference={ticket.reference}
              status={ticket.checkedIn ? "Checked in" : TICKET_STATUS[ticket.status]}
              where={where || undefined}
              price={priceOf(order, ticket)}
              image={image}
              themeId={themeId}
              posterId={posterId}
              fontId={fontId}
              style={passStyle}
              download={ticket.status === "active" || ticket.status === "refund_pending"}
            />
            {canSayArrival(order, ticket) && (
              <TicketArrival orderRef={order.reference} ticket={ticket} />
            )}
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
