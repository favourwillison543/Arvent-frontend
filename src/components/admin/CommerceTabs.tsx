"use client";

import { useState } from "react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import Input from "@/components/ui/Input";
import { koboFrom } from "@/components/tickets/TicketTypeDialog";
import { admin, type AdminPayment, type ListQuery } from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import {
  when,
  label,
  useList,
  Status,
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
      <QueryTable
        label="Orders"
        list={list}
        empty="No orders found."
        columns={[
          { header: "Order", cell: (o) => <>{o.reference}<Sub>{when(o.createdAt)}</Sub></> },
          { header: "Event", wrap: true, cell: (o) => o.event.name },
          { header: "Buyer", wrap: true, cell: (o) => <>{o.purchaserName}<Sub>{o.purchaserEmail}</Sub></> },
          { header: "Total", numeric: true, cell: (o) => naira(o.totalKobo) },
          {
            header: "Status",
            wrap: true,
            cell: (o) => (
              <>
                <Status value={o.status} />
                {o.manualReviewReason && <Sub>{o.manualReviewReason}</Sub>}
              </>
            ),
          },
        ]}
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
      <QueryTable
        label="Transactions"
        list={list}
        empty="No transactions found."
        columns={[
          {
            header: "Transaction",
            wrap: true,
            cell: (p) => (
              <>
                <span className="block first-letter:uppercase">{label(p.purpose)}</span>
                <Sub>
                  {p.reference}
                  <br />
                  {when(p.paidAt ?? p.createdAt)}
                </Sub>
              </>
            ),
          },
          {
            header: "Status",
            wrap: true,
            cell: (p) => (
              <>
                <Status value={p.status} />
                {(p.channel || p.refunds.length > 0 || p.gatewayResponse) && (
                  <Sub>
                    {[
                      p.channel && label(p.channel),
                      p.refunds.length > 0 && `${p.refunds.length} refund(s)`,
                      p.gatewayResponse,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Sub>
                )}
              </>
            ),
          },
          { header: "Paid", numeric: true, cell: (p) => naira(p.amountKobo) },
          {
            header: "Organiser gets",
            numeric: true,
            cell: (p) => (p.organizerProceedsKobo != null ? naira(p.organizerProceedsKobo) : "–"),
          },
          {
            header: "Paystack fee",
            numeric: true,
            cell: (p) =>
              p.feeKobo == null ? (
                "–"
              ) : (
                <>
                  {naira(p.feeKobo)}
                  {p.feeBearer === "subaccount" && <Sub>paid by organiser (old split)</Sub>}
                </>
              ),
          },
          {
            header: "Arvent net",
            numeric: true,
            cell: (p) => (
              <>
                {p.arventNetKobo != null ? naira(p.arventNetKobo) : "–"}
                {p.commissionKobo != null && <Sub>commission {naira(p.commissionKobo)}</Sub>}
                {!!p.buyerChargeKobo && <Sub>buyer charge {naira(p.buyerChargeKobo)}</Sub>}
              </>
            ),
          },
        ]}
        actions={(p) => (
          <>
            <Button size="sm" variant="ghost" disabled={busy === p.id} onClick={() => void reverify(p)}>
              Re-verify
            </Button>
            {(p.status === "success" || p.status === "duplicate") && (
              <Button size="sm" variant="outline" onClick={() => setRefunding(p)}>
                Record refund
              </Button>
            )}
          </>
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
      <QueryTable
        label="Refunds"
        list={list}
        empty="No refunds found."
        columns={[
          { header: "Payment", cell: (r) => <>{r.payment.reference}<Sub>{when(r.createdAt)}</Sub></> },
          { header: "Amount", numeric: true, cell: (r) => naira(r.amountKobo) },
          { header: "Reason", wrap: true, cell: (r) => <>{r.reason}<Sub>by {r.initiatedBy ?? "–"}</Sub></> },
          { header: "Paystack reference", cell: (r) => r.providerReference ?? "–" },
          { header: "Status", cell: (r) => <Status value={r.status} /> },
        ]}
        actions={(r) =>
          ["pending", "processing", "needs_attention"].includes(r.status) ? (
            <>
              <Button size="sm" onClick={() => setActing({ id: r.id, kind: "complete" })}>
                Complete
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setActing({ id: r.id, kind: "fail" })}>
                Failed
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setActing({ id: r.id, kind: "cancel" })}>
                Cancel
              </Button>
            </>
          ) : null
        }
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
