"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useDashboard } from "@/components/event-dashboard/ui";
import { usePublishEvent } from "@/hooks/useEvents";
import { useAuth } from "@/hooks/useAuth";
import {
  payouts,
  ticketing,
  type TicketType,
  type TicketTypeInput,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

import TicketTypeDialog from "./TicketTypeDialog";
import SalesPanel from "./SalesPanel";
import TicketLook from "./TicketLook";
import PublishChecklist from "./PublishChecklist";
import TicketTypeList from "./TicketTypeList";
import { applyPending, loadPending } from "./pendingTypes";

export const ticketTypesKey = (eventId: string) =>
  ["ticket-types", eventId] as const;

/**
 * The Tickets tab of a paid event (spec §7): ticket types, what's needed to
 * publish, and once it is live, sales and orders.
 */
export default function TicketsPage() {
  const { id, event, retry } = useDashboard();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { publishEvent, isPublishing } = usePublishEvent();

  const types = useQuery({
    queryKey: ticketTypesKey(id),
    queryFn: () => ticketing.types(id),
  });
  const payout = useQuery({
    queryKey: ["payouts", "account"],
    queryFn: payouts.account,
  });

  const [editing, setEditing] = useState<TicketType | "new" | null>(null);
  const [removing, setRemoving] = useState<TicketType | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingLeft, setPendingLeft] = useState(0);

  // Ticket types set up during creation that didn't fit yet (seats unpaid):
  // try again whenever this tab opens, e.g. after the seat payment.
  useEffect(() => {
    if (!loadPending(id).length) return;
    let live = true;
    void applyPending(id).then(({ added, left }) => {
      if (!live) return;
      setPendingLeft(left);
      if (added) {
        toast.success(
          `Added ${added} ticket type${added === 1 ? "" : "s"} from your setup.`,
        );
        void queryClient.invalidateQueries({ queryKey: ticketTypesKey(id) });
      }
    });
    return () => {
      live = false;
    };
  }, [id, queryClient]);

  const readOnly = !!event.archivedAt || event.status === "cancelled";
  const draft = event.status === "draft";
  const list = types.data?.ticketTypes ?? [];
  const activeTypes = list.filter((t) => t.isActive && !t.archivedAt);

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: ticketTypesKey(id) });

  if (event.admissionMethod !== "paid_tickets") {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        This event uses free RSVP, so there are no tickets to sell.
      </p>
    );
  }

  const save = async (input: TicketTypeInput) => {
    if (editing && editing !== "new")
      await ticketing.updateType(id, editing.id, input);
    else await ticketing.createType(id, input);
    refresh();
    toast.success("Ticket type saved.");
  };

  const toggle = async (type: TicketType) => {
    setBusy(true);
    try {
      await ticketing.updateType(id, type.id, { isActive: !type.isActive });
      refresh();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t change this ticket type."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      const { archived } = await ticketing.removeType(id, removing.id);
      toast.success(
        archived
          ? "Stopped and archived: it already has sales."
          : "Ticket type removed.",
      );
      refresh();
      setRemoving(null);
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t remove this ticket type."));
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    try {
      await publishEvent(id);
      toast.success("Your event is live. Tickets are on sale.");
      retry();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t publish this event."));
    }
  };

  const payoutReady = !!payout.data?.active && !payout.data?.pendingReview;
  const settingsHref = `/settings?returnTo=${encodeURIComponent(`/events/${id}/tickets`)}#payouts`;
  const checklist = [
    {
      done: user?.emailVerified !== false,
      label: "Email verified",
      href: settingsHref,
    },
    { done: payoutReady, label: "Payout account active", href: settingsHref },
    { done: activeTypes.length > 0, label: "At least one ticket type" },
  ];

  return (
    <div className="grid w-full gap-6 text-foreground lg:grid-cols-12">
      {/* Left: what's for sale and how it's selling. Right: getting live and the look. */}
      <div className="min-w-0 space-y-6 lg:col-span-7">
        {pendingLeft > 0 && !readOnly && (
          <p className="rounded-panel border border-border bg-surface px-4 py-3 text-sm">
            {pendingLeft} ticket type{pendingLeft === 1 ? "" : "s"} from setup
            need more seats than this event has. Add seats on the overview, and
            they’re added here automatically.
          </p>
        )}
        <TicketTypeList
          types={types}
          readOnly={readOnly}
          busy={busy}
          setEditing={setEditing}
          toggle={toggle}
          setRemoving={setRemoving}
        />
        {!draft && <SalesPanel eventId={id} />}
      </div>

      <aside className="min-w-0 space-y-6 lg:col-span-5">
        {draft && (
          <PublishChecklist
            checklist={checklist}
            isPublishing={isPublishing}
            readOnly={readOnly}
            publish={publish}
          />
        )}
        <TicketLook
          eventId={id}
          draft={event.draft}
          passStyle={event.passStyle}
          readOnly={readOnly}
          onSaved={retry}
        />
      </aside>

      {editing && (
        <TicketTypeDialog
          type={editing === "new" ? undefined : editing}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}

      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          description={
            removing.quantitySold > 0
              ? "It has sales, so it will be stopped and archived. Tickets already sold stay valid."
              : "Nobody has bought it yet, so it will be deleted."
          }
          confirmLabel="Remove"
          busy={busy}
          onConfirm={() => void remove()}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
