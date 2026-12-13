"use client";

import { useState } from "react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { koboFrom } from "@/components/tickets/TicketTypeDialog";
import { admin, type AdminPayment, type ListQuery } from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import {
  when,
  label,
  useList,
  ListShell,
  Row,
  Filters,
  ReasonDialog,
  useRefresh,
} from "./kit";

export function Orders() {
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("orders", admin.orders, query);
  return (
    <>
      <Filters
        statuses={[
          "paid",
          "pending",
          "manual_review",
          "refund_pending",
          "refunded",
          "expired",
        ]}
        query={query}
        setQuery={setQuery}
        search="Order reference or email"
      />
      <ListShell
        list={list}
        render={(o) => (
          <Row
            key={o.id}
            title={`${o.reference} · ${o.event.name}`}
            meta={`${o.purchaserName} · ${o.purchaserEmail} · ${when(o.createdAt)}${o.manualReviewReason ? ` · ${o.manualReviewReason}` : ""}`}
            side={
              <>
                <p className="font-semibold tabular-nums">
                  {naira(o.totalKobo)}
                </p>
                <p className="text-xs capitalize text-muted-foreground">
                  {label(o.status)}
                </p>
              </>
            }
          />
        )}
      />
    </>
  );
}

export function Payments() {
  const refresh = useRefresh();
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("payments", admin.payments, query);
  const [refunding, setRefunding] = useState<AdminPayment | null>(null);
  const [busy, setBusy] = useState("");

  const reverify = async (p: AdminPayment) => {
    setBusy(p.id);
    try {
      await admin.reverify(p.id);
      toast.success(`Checked ${p.reference} with Paystack.`);
      refresh();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t re-verify that payment."));
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <Filters
        statuses={["success", "pending", "failed", "abandoned", "duplicate"]}
        query={query}
        setQuery={setQuery}
        search="Exact payment reference"
      />
      <ListShell
        list={list}
        render={(p) => (
          <Row
            key={p.id}
            title={`${p.reference} · ${label(p.purpose)}`}
            meta={[
              when(p.createdAt),
              p.channel,
              p.feeKobo != null ? `fee ${naira(p.feeKobo)}` : null,
              p.commissionKobo != null
                ? `commission ${naira(p.commissionKobo)}`
                : null,
              p.buyerChargeKobo
                ? `buyer charge ${naira(p.buyerChargeKobo)}`
                : null,
              p.organizerProceedsKobo != null
                ? `organiser ${naira(p.organizerProceedsKobo)}`
                : null,
              p.arventNetKobo != null
                ? `Arvent net ${naira(p.arventNetKobo)}`
                : null,
              p.feeBearer === "subaccount"
                ? "fee paid by organiser (old split)"
                : null,
              p.refunds.length ? `${p.refunds.length} refund(s)` : null,
              p.gatewayResponse,
            ]
              .filter(Boolean)
              .join(" · ")}
            side={
              <>
                <p className="font-semibold tabular-nums">
                  {naira(p.amountKobo)}
                </p>
                <p className="text-xs capitalize text-muted-foreground">
                  {label(p.status)}
                </p>
              </>
            }
            actions={
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy === p.id}
                  onClick={() => void reverify(p)}
                >
                  Re-verify
                </Button>
                {(p.status === "success" || p.status === "duplicate") && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRefunding(p)}
                  >
                    Record refund
                  </Button>
                )}
              </>
            }
          />
        )}
      />
      {refunding && (
        <RefundDialog
          payment={refunding}
          onDone={refresh}
          onClose={() => setRefunding(null)}
        />
      )}
    </>
  );
}

function RefundDialog({
  payment,
  onDone,
  onClose,
}: {
  payment: AdminPayment;
  onDone: () => void;
  onClose: () => void;
}) {
  // What earlier refunds have not returned yet.
  const left =
    payment.amountKobo -
    payment.refunds
      .filter((r) => r.status !== "failed" && r.status !== "cancelled")
      .reduce((sum, r) => sum + r.amountKobo, 0);
  const [amount, setAmount] = useState(String(left / 100));
  const [providerRef, setProviderRef] = useState("");
  const [completed, setCompleted] = useState(false);
  const kobo = koboFrom(amount);
  const invalid = kobo === null || kobo < 1 || kobo > left;

  return (
    <ReasonDialog
      title={`Record a refund for ${payment.reference}`}
      description="Issue the refund in the Paystack dashboard first, then record it here. Tickets stay valid until the whole payment has been returned."
      confirm="Record refund"
      extra={
        <>
          <Input
            label="Amount (₦)"
            inputMode="decimal"
            value={amount}
            error={
              invalid
                ? left > 0
                  ? `Between ₦0.01 and ${naira(left)}.`
                  : "This payment has already been refunded in full."
                : undefined
            }
            onChange={(e) => setAmount(e.target.value)}
          />
          <Input
            label="Paystack refund reference (optional)"
            value={providerRef}
            onChange={(e) => setProviderRef(e.target.value)}
          />
          {providerRef.trim() && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
              />
              Paystack already shows this refund as processed
            </label>
          )}
        </>
      }
      onSubmit={async (reason) => {
        if (invalid || kobo === null) throw new Error("Enter a valid amount.");
        await admin.recordRefund(payment.id, {
          amountKobo: kobo,
          reason,
          providerReference: providerRef.trim() || null,
          completed: !!providerRef.trim() && completed,
        });
        toast.success("Refund recorded.");
        onDone();
      }}
      onClose={onClose}
    />
  );
}

export function Refunds() {
  const refresh = useRefresh();
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("refunds", admin.refunds, query);
  const [acting, setActing] = useState<{
    id: string;
    kind: "complete" | "fail" | "cancel";
  } | null>(null);
  const [providerRef, setProviderRef] = useState("");

  return (
    <>
      <Filters
        statuses={["pending", "processing", "needs_attention", "completed", "failed", "cancelled"]}
        query={query}
        setQuery={setQuery}
      />
      <ListShell
        list={list}
        render={(r) => (
          <Row
            key={r.id}
            title={`${r.payment.reference} · ${naira(r.amountKobo)}`}
            meta={`${r.reason} · by ${r.initiatedBy ?? "–"} · ${when(r.createdAt)}${r.providerReference ? ` · ${r.providerReference}` : ""}`}
            side={
              <p className="text-xs capitalize text-muted-foreground">
                {label(r.status)}
              </p>
            }
            actions={
              ["pending", "processing", "needs_attention"].includes(r.status) ? (
                <>
                  <Button
                    size="sm"
                    onClick={() => setActing({ id: r.id, kind: "complete" })}
                  >
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setActing({ id: r.id, kind: "fail" })}
                  >
                    Failed
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setActing({ id: r.id, kind: "cancel" })}
                  >
                    Cancel
                  </Button>
                </>
              ) : null
            }
          />
        )}
      />
      {acting && (
        <ReasonDialog
          title={
            acting.kind === "complete"
              ? "Mark this refund completed?"
              : acting.kind === "fail"
                ? "Mark this refund failed?"
                : "Cancel this refund?"
          }
          description={
            acting.kind === "complete"
              ? "Only once Paystack shows it as processed. The buyer is told. Tickets are revoked only when the whole payment has been returned."
              : undefined
          }
          confirm="Confirm"
          optional
          destructive={acting.kind !== "complete"}
          extra={
            acting.kind === "complete" ? (
              <Input
                label="Paystack refund reference"
                value={providerRef}
                onChange={(e) => setProviderRef(e.target.value)}
              />
            ) : undefined
          }
          onSubmit={async (note) => {
            if (acting.kind === "complete")
              await admin.completeRefund(acting.id, providerRef.trim());
            else if (acting.kind === "fail")
              await admin.failRefund(acting.id, note);
            else await admin.cancelRefund(acting.id, note);
            toast.success("Refund updated.");
            refresh();
          }}
          onClose={() => {
            setActing(null);
            setProviderRef("");
          }}
        />
      )}
    </>
  );
}
