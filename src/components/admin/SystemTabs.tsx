"use client";

import { useState } from "react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { admin, type ListQuery } from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import {
  when,
  label,
  useList,
  ListShell,
  Row,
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
      <ListShell
        list={list}
        render={(w) => (
          <Row
            key={w.id}
            title={`${w.eventType}${w.reference ? ` · ${w.reference}` : ""}`}
            meta={`${when(w.receivedAt)} · ${w.attempts} attempt(s)${w.lastError ? ` · ${w.lastError}` : ""}`}
            side={
              <p className="text-xs capitalize text-muted-foreground">
                {label(w.status)}
              </p>
            }
            actions={
              w.status === "failed" ||
              w.status === "unmatched" ||
              w.status === "received" ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === w.id}
                  onClick={() => void retry(w.id)}
                >
                  Retry
                </Button>
              ) : null
            }
          />
        )}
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
      <ListShell
        list={list}
        render={(u) => (
          <Row
            key={u.id}
            title={`${label(u.type)} · ${u.quantity}`}
            meta={`Event ${u.eventId} · ${when(u.createdAt)}${u.fulfilledAt ? ` · fulfilled ${when(u.fulfilledAt)}` : ""}`}
            side={
              <>
                <p className="font-semibold tabular-nums">
                  {naira(u.totalKobo)}
                </p>
                <p className="text-xs capitalize text-muted-foreground">
                  {label(u.status)}
                </p>
              </>
            }
          />
        )}
      />
    </>
  );
}

export function Audit() {
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("audit", admin.audit, query);
  return (
    <>
      <Filters
        statuses={[]}
        query={query}
        setQuery={setQuery}
        search="Correlation id"
      />
      <ListShell
        list={list}
        render={(a) => (
          <Row
            key={a.id}
            title={a.action}
            meta={`${when(a.createdAt)} · ${a.actorType ?? "system"}${a.actorId ? ` ${a.actorId.slice(0, 8)}` : ""}${a.eventId ? ` · event ${a.eventId.slice(0, 8)}` : ""}`}
          />
        )}
      />
    </>
  );
}
