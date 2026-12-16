"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { SkeletonRows } from "@/components/ui/Skeleton";
import {
  admin,
  type AdminOrganizerDetail,
  type EventAction,
  type ListQuery,
} from "@/lib/api/admin";
import { naira } from "@/lib/api/billing";
import {
  when,
  label,
  useList,
  Status,
  Filters,
  ReasonDialog,
  useRefresh,
} from "./kit";

export function Organizers() {
  const [query, setQuery] = useState<ListQuery>({});
  const list = useList("organizers", admin.organizers, query);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      <Filters
        statuses={["suspended"]}
        query={query}
        setQuery={setQuery}
        search="Search name or email"
      />
      <QueryTable
        label="Organisers"
        list={list}
        empty="No organisers found."
        columns={[
          { header: "Organiser", wrap: true, cell: (o) => <>{o.name || o.email}<Sub>{o.email}</Sub></> },
          { header: "Events", numeric: true, cell: (o) => o.events },
          { header: "Email", cell: (o) => (o.emailVerified ? "Verified" : "Not verified") },
          { header: "Joined", cell: (o) => when(o.createdAt) },
          { header: "Account", cell: (o) => <Status value={o.suspended ? "suspended" : "active"} /> },
        ]}
        actions={(o) => (
          <Button size="sm" variant="outline" onClick={() => setOpen(o.id)}>
            Open
          </Button>
        )}
      />
      {open && <OrganizerDialog id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const EVENT_ACTIONS: [EventAction, string][] = [
  ["hold", "Hold"],
  ["release-hold", "Release hold"],
  ["unpublish", "Unpublish"],
  ["cancel", "Cancel"],
  ["archive", "Archive"],
];

/** Only what would change something: the API refuses the rest. */
function actionsFor(e: AdminOrganizerDetail["events"][number]) {
  const open: Record<EventAction, boolean> = {
    hold: !e.adminHoldAt,
    "release-hold": !!e.adminHoldAt,
    unpublish: e.status === "published",
    cancel: e.status !== "cancelled",
    archive: !e.archivedAt,
  };
  return EVENT_ACTIONS.filter(([action]) => open[action]);
}

function OrganizerDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const refresh = useRefresh();
  const query = useQuery({
    queryKey: ["admin", "organizer", id],
    queryFn: () => admin.organizer(id),
  });
  const [action, setAction] = useState<
    | { kind: "suspend" | "reinstate" }
    | {
        kind: "event";
        event: AdminOrganizerDetail["events"][number];
        action: EventAction;
      }
    | null
  >(null);
  const o = query.data;

  return (
    <Modal title={o?.name || "Organiser"} onClose={onClose}>
      {!o ? (
        <SkeletonRows count={3} />
      ) : (
        <div className="space-y-5 text-sm">
          <div>
            <p>
              {o.email}
              {o.phoneNumber ? ` · ${o.phoneNumber}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {o.sales.orders} paid orders · {naira(o.sales.grossKobo)} gross ·{" "}
              {naira(o.sales.commissionKobo)} commission
            </p>
            {o.suspendedAt && (
              <p className="mt-1 text-xs text-destructive">
                Suspended {when(o.suspendedAt)}: {o.suspensionReason}
              </p>
            )}
            <Button
              className="mt-3"
              size="sm"
              variant={o.suspendedAt ? "outline" : "destructive"}
              onClick={() =>
                setAction({ kind: o.suspendedAt ? "reinstate" : "suspend" })
              }
            >
              {o.suspendedAt ? "Reinstate" : "Suspend"}
            </Button>
          </div>

          <div>
            <p className="font-semibold">Payout accounts</p>
            {o.payoutAccounts.length === 0 ? (
              <p className="text-xs text-muted-foreground">None.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-xs">
                {o.payoutAccounts.map((a) => (
                  <li key={a.id}>
                    {a.bankName} {a.accountNumberMasked} · {a.accountName} ·{" "}
                    <span className="capitalize">{label(a.status)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="font-semibold">Events</p>
            <ul className="mt-1 divide-y divide-border">
              {o.events.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center gap-2 py-2"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {e.name}
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · {e.status}
                      {e.admissionMethod === "paid_tickets" ? " · paid" : ""}
                      {e.adminHoldAt ? " · on hold" : ""}
                      {e.archivedAt ? " · archived" : ""}
                    </span>
                  </span>
                  <select
                    aria-label={`Action for ${e.name}`}
                    className="rounded-control border border-border bg-transparent px-2 py-1 text-xs"
                    value=""
                    onChange={(ev) =>
                      ev.target.value &&
                      setAction({
                        kind: "event",
                        event: e,
                        action: ev.target.value as EventAction,
                      })
                    }
                  >
                    <option value="">Action…</option>
                    {actionsFor(e).map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {action?.kind === "suspend" && o && (
        <ReasonDialog
          title={`Suspend ${o.name}?`}
          description="Signs them out everywhere and blocks sign-in, ticket sales and purchases. Nothing is deleted."
          confirm="Suspend"
          destructive
          onSubmit={async (reason) => {
            await admin.suspend(o.id, reason);
            toast.success("Organiser suspended.");
            refresh();
          }}
          onClose={() => setAction(null)}
        />
      )}
      {action?.kind === "reinstate" && o && (
        <ReasonDialog
          title={`Reinstate ${o.name}?`}
          confirm="Reinstate"
          optional
          onSubmit={async (note) => {
            await admin.reinstate(o.id, note);
            toast.success("Organiser reinstated.");
            refresh();
          }}
          onClose={() => setAction(null)}
        />
      )}
      {action?.kind === "event" && (
        <ReasonDialog
          title={`${EVENT_ACTIONS.find(([v]) => v === action.action)?.[1]} “${action.event.name}”?`}
          description="Orders, payments and tickets are never deleted."
          confirm="Confirm"
          optional={
            action.action === "release-hold" || action.action === "archive"
          }
          destructive={action.action === "cancel" || action.action === "hold"}
          onSubmit={async (reason) => {
            await admin.eventAction(action.event.id, action.action, reason);
            toast.success("Done.");
            refresh();
          }}
          onClose={() => setAction(null)}
        />
      )}
    </Modal>
  );
}
