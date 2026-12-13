"use client";

import { toast } from "sonner";

import Button from "@/components/ui/Button";
import { usePublishEvent } from "@/hooks/useEvents";
import { describeError } from "@/lib/http/errorMessage";

import { useDashboard } from "./ui";

/**
 * A draft is invisible to guests. Say so on the event page, with the one next
 * step: a paid event finishes on its Tickets tab (tickets, payouts, then
 * publish); a free one can be published from here.
 */
export default function DraftNotice() {
  const { event, retry } = useDashboard();
  const { publishEvent, isPublishing } = usePublishEvent();
  if (event.status !== "draft") return null;

  const paid = event.admissionMethod === "paid_tickets";

  const publish = async () => {
    try {
      await publishEvent(event.id);
      toast.success("Your event is live.");
      retry();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t publish this event."));
    }
  };

  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-panel border border-border bg-surface px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">This event is a draft</p>
        <p className="text-xs text-muted-foreground">
          {paid
            ? "Guests can’t see it yet. Add your tickets and a payout account, then publish."
            : "Guests can’t see it yet. Publish it to share the invitation."}
        </p>
      </div>
      {paid ? (
        <Button size="sm" href={`/events/${event.id}/tickets`}>
          Finish setup
        </Button>
      ) : (
        <Button size="sm" disabled={isPublishing} onClick={() => void publish()}>
          {isPublishing ? "Publishing…" : "Publish"}
        </Button>
      )}
    </div>
  );
}
