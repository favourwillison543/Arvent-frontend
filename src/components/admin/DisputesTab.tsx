"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import { admin, type AdminDispute, type ListQuery } from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import { deadlineText } from "./deadline";
import { Filters, label, ReasonDialog, Status, useList, useRefresh, when } from "./kit";

type Deciding = { dispute: AdminDispute; kind: "won" | "lost" | "withdraw" | "keep" };

const TEXT: Record<Deciding["kind"], { title: string; description: string; confirm: string; done: string }> = {
  won: {
    title: "Record this chargeback as won?",
    description:
      "Only if Paystack shows the payment stands. Tickets work again if the event hasn’t ended.",
    confirm: "Record as won",
    done: "Recorded as won.",
  },
  lost: {
    title: "Record this chargeback as lost?",
    description:
      "Only if Paystack shows the money went back to the buyer. Tickets are revoked; guests and the event are kept.",
    confirm: "Record as lost",
    done: "Recorded as lost.",
  },
  withdraw: {
    title: "Take back what was bought?",
    description:
      "Removes these extra seats or photos, or ends this plan month. Guests, photos, events and the account are kept.",
    confirm: "Take it back",
    done: "Taken back.",
  },
  keep: {
    title: "Let the organiser keep it?",
    description: "Nothing changes for the organiser.",
    confirm: "Let them keep it",
    done: "Recorded.",
  },
};

const PLAN: Record<string, string> = { plus: "Plus plan", pro: "Pro plan" };

function boughtWhat(d: AdminDispute) {
  const { order, usagePurchase, subscriptionPurchase } = d.payment;
  if (order) return `Order ${order.reference}`;
  if (usagePurchase)
    return `${usagePurchase.quantity} ${usagePurchase.type === "additional_capacity" ? "extra seats" : "photos"}`;
  return PLAN[subscriptionPurchase?.plan ?? ""] ?? label(d.payment.purpose);
}

/**
 * Chargebacks: a buyer's bank disputing a payment. Arvent records them and
 * protects the tickets; answering is always done by a person in Paystack.
 */
export function Disputes() {
  const refresh = useRefresh();
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("disputes", admin.disputes, query);
  const [deciding, setDeciding] = useState<Deciding | null>(null);
  const [checking, setChecking] = useState("");

  const check = async (d: AdminDispute) => {
    setChecking(d.id);
    try {
      const { dispute } = await admin.refreshDispute(d.id);
      toast.success(`Paystack says: ${dispute.providerStatus ?? "unknown"}.`);
      refresh();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t check with Paystack."));
    } finally {
      setChecking("");
    }
  };

  return (
    <>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
        Answer chargebacks in the Paystack dashboard. If nobody answers before the deadline, Paystack
        accepts it and returns the money. Arvent never answers for you.
      </p>
      <Filters
        statuses={["open", "needs_review", "won", "lost"]}
        query={query}
        setQuery={setQuery}
      />
      <QueryTable
        label="Chargebacks"
        list={list}
        empty="No chargebacks."
        columns={[
          {
            header: "Bought",
            wrap: true,
            cell: (d) => <>{boughtWhat(d)}<Sub>{d.payment.event?.name ?? "No event"}</Sub></>,
          },
          { header: "Amount", numeric: true, cell: (d) => naira(d.amountKobo) },
          { header: "Payment", cell: (d) => <>{d.payment.reference}<Sub>Paystack {d.providerDisputeId}</Sub></> },
          {
            header: "Since",
            cell: (d) => (
              <>
                {when(d.createdAt)}
                {d.reminderCount > 0 && <Sub>{d.reminderCount} reminder(s)</Sub>}
              </>
            ),
          },
          {
            header: "Status",
            wrap: true,
            cell: (d) => (
              <>
                <Status value={d.status} />
                {d.status === "open" && (
                  <span
                    className={`mt-1 flex items-center gap-1 text-xs font-semibold ${d.urgent ? "text-destructive" : ""}`}
                  >
                    {d.urgent && <AlertTriangle aria-hidden className="size-3.5 shrink-0" />}
                    {deadlineText(d.dueAt)}
                  </span>
                )}
                {(d.providerResolution || d.note || (d.entitlement && d.entitlement !== "undecided")) && (
                  <Sub>
                    {[
                      d.providerResolution && `result: ${d.providerResolution}`,
                      d.entitlement && d.entitlement !== "undecided" && `purchase ${d.entitlement}`,
                      d.note,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Sub>
                )}
              </>
            ),
          },
        ]}
        actions={(d) =>
              d.status === "open" || d.status === "needs_review" ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={checking === d.id}
                    onClick={() => void check(d)}
                  >
                    Check Paystack
                  </Button>
                  {d.status === "needs_review" && (
                    <>
                      <Button size="sm" onClick={() => setDeciding({ dispute: d, kind: "won" })}>
                        Won
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeciding({ dispute: d, kind: "lost" })}
                      >
                        Lost
                      </Button>
                    </>
                  )}
                </>
              ) : d.entitlement === "undecided" ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeciding({ dispute: d, kind: "withdraw" })}
                  >
                    Take back
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeciding({ dispute: d, kind: "keep" })}
                  >
                    Let them keep it
                  </Button>
                </>
              ) : null
        }
      />
      {deciding && (
        <ReasonDialog
          title={TEXT[deciding.kind].title}
          description={TEXT[deciding.kind].description}
          confirm={TEXT[deciding.kind].confirm}
          destructive={deciding.kind === "lost" || deciding.kind === "withdraw"}
          onSubmit={async (note) => {
            const { dispute, kind } = deciding;
            if (kind === "won" || kind === "lost") await admin.decideDispute(dispute.id, kind, note);
            else await admin.decideEntitlement(dispute.id, kind === "withdraw", note);
            toast.success(TEXT[kind].done);
            refresh();
          }}
          onClose={() => setDeciding(null)}
        />
      )}
    </>
  );
}

/** On the overview, above everything else, while a deadline is close. */
export function DisputeWarning({ count, onOpen }: { count: number; onOpen: () => void }) {
  if (!count) return null;
  return (
    <div
      role="alert"
      className="mb-8 flex flex-wrap items-center gap-4 rounded-panel border border-destructive bg-destructive/10 p-4 sm:p-5"
    >
      <AlertTriangle aria-hidden className="size-6 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {count === 1 ? "1 chargeback needs an answer now" : `${count} chargebacks need an answer now`}
        </p>
        <p className="text-sm text-muted-foreground">
          If the deadline passes, Paystack accepts it and returns the money.
        </p>
      </div>
      <Button size="sm" onClick={onOpen}>
        Open chargebacks
      </Button>
    </div>
  );
}
