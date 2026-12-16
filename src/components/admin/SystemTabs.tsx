"use client";

import { useState } from "react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { admin, type ListQuery } from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import {
  when,
  label,
  useList,
  Status,
  Filters,
  useRefresh,
} from "./kit";

export function Webhooks() {
  const refresh = useRefresh();
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("webhooks", admin.webhooks, query);
  const [busy, setBusy] = useState("");

  const retry = async (id: string) => {
    setBusy(id);
    try {
      await admin.retryWebhook(id);
      toast.success("Webhook processed again.");
      refresh();
    } catch (cause) {
      toast.error(describeError(cause, "The retry failed."));
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <Filters
        statuses={[
          "received",
          "processing",
          "processed",
          "failed",
          "unmatched",
        ]}
        query={query}
        setQuery={setQuery}
        search="Exact payment reference"
      />
      <QueryTable
        label="Webhooks"
        list={list}
        empty="No webhooks found."
        columns={[
          { header: "Event", cell: (w) => <>{w.eventType}<Sub>{when(w.receivedAt)}</Sub></> },
          { header: "Reference", cell: (w) => w.reference ?? "–" },
          { header: "Attempts", numeric: true, cell: (w) => w.attempts },
          { header: "Last error", wrap: true, cell: (w) => w.lastError ?? "–" },
          { header: "Status", cell: (w) => <Status value={w.status} /> },
        ]}
        actions={(w) =>
          w.status === "failed" || w.status === "unmatched" || w.status === "received" ? (
            <Button size="sm" variant="outline" disabled={busy === w.id} onClick={() => void retry(w.id)}>
              Retry
            </Button>
          ) : null
        }
      />
    </>
  );
}

export function UsagePurchases() {
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("usage", admin.usagePurchases, query);
  return (
    <>
      <Filters
        statuses={["pending", "fulfilled", "cancelled"]}
        query={query}
        setQuery={setQuery}
      />
      <QueryTable
        label="Usage purchases"
        list={list}
        empty="No purchases found."
        columns={[
          {
            header: "Bought",
            cell: (u) => (
              <>
                <span className="inline-block first-letter:uppercase">{label(u.type)}</span>
                <Sub>{when(u.createdAt)}</Sub>
              </>
            ),
          },
          { header: "Quantity", numeric: true, cell: (u) => u.quantity },
          { header: "Total", numeric: true, cell: (u) => naira(u.totalKobo) },
          { header: "Event id", wrap: true, cell: (u) => <span className="text-xs">{u.eventId}</span> },
          { header: "Given", cell: (u) => when(u.fulfilledAt) },
          { header: "Status", cell: (u) => <Status value={u.status} /> },
        ]}
      />
    </>
  );
}

/** The API matches the start of the action's name. */
const AUDIT_AREAS = [
  ["", "All actions"],
  ["admin.", "Admin"],
  ["auth.", "Sign-in"],
  ["event.", "Events"],
  ["guest.", "Guests"],
  ["gate.", "Door"],
  ["order.", "Orders"],
  ["payment.", "Payments"],
  ["payout.", "Payouts"],
  ["refund.", "Refunds"],
  ["ticket", "Tickets"],
  ["usage_purchase.", "Seats and photos"],
  ["subscription_purchase.", "Plans"],
  ["webhook.", "Webhooks"],
] as const;

export function Audit() {
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("audit", admin.audit, query);
  return (
    <>
      <div className="flex flex-wrap items-start gap-2">
        <Select
          aria-label="Kind of action"
          wrapperClassName="w-full sm:w-56"
          value={query.action ?? ""}
          onChange={(e) => setQuery({ ...query, action: e.target.value || undefined })}
        >
          {AUDIT_AREAS.map(([prefix, text]) => (
            <option key={prefix} value={prefix}>
              {text}
            </option>
          ))}
        </Select>
        <Input
          aria-label="Correlation id"
          placeholder="Correlation id"
          wrapperClassName="mb-4 w-full sm:w-72"
          value={query.q ?? ""}
          onChange={(e) => setQuery({ ...query, q: e.target.value })}
        />
      </div>
      <QueryTable
        label="Audit log"
        list={list}
        empty="No entries found."
        columns={[
          { header: "Action", wrap: true, cell: (a) => a.action },
          { header: "When", cell: (a) => when(a.createdAt) },
          {
            header: "By",
            cell: (a) => `${a.actorType ?? "system"}${a.actorId ? ` ${a.actorId.slice(0, 8)}` : ""}`,
          },
          { header: "Event", cell: (a) => a.eventId?.slice(0, 8) ?? "–" },
        ]}
      />
    </>
  );
}
