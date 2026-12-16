"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { SkeletonRows } from "@/components/ui/Skeleton";
import { eventEmails, type EmailWaitReason, type UnsentEmail } from "@/lib/api/eventEmails";
import { describeError } from "@/lib/http/errorMessage";
import { loadError } from "@/lib/http/queryState";

export const eventEmailKeys = {
  status: (eventId: string) => ["event-emails", eventId, "status"] as const,
  unsent: (eventId: string) => ["event-emails", eventId, "unsent"] as const,
};

const WAITING: Record<EmailWaitReason, string> = {
  minute_limit: "Sending a few each minute",
  daily_limit: "Waiting for your daily allowance to free up",
  platform_limit: "Waiting for Arvent’s daily allowance",
  recipient_limit: "Waiting: this address got many emails today",
  email_unverified: "Waiting for you to verify your email address",
  event_on_hold: "Paused while this event is on hold",
  organizer_suspended: "Paused",
};

const KIND: Record<string, string> = {
  event_update: "Event update",
  event_changed: "Event details changed",
  event_cancelled: "Event cancelled",
  order_event_cancelled: "Event cancelled",
  event_reminder: "Reminder",
  reconfirmation_request: "Reconfirmation",
  rsvp_confirmation: "You’re in",
  tickets_issued: "Tickets (resent)",
};

/** Why an email is still waiting, in the host's words. */
export const waitingText = (reason: EmailWaitReason | null | undefined) =>
  (reason && WAITING[reason]) || "Next in line";

/**
 * Guest emails that have not gone out, and how much of today's allowance is
 * left. Waiting emails send by themselves; the list names each person so the
 * host can reach anyone urgent another way.
 */
export default function GuestEmailStatus({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false);
  const status = useQuery({
    queryKey: eventEmailKeys.status(eventId),
    queryFn: () => eventEmails.status(eventId),
    refetchInterval: 15_000,
  });

  if (!status.data) return null;
  const { limits, delivery } = status.data;
  const waiting = delivery.waiting.reduce((n, w) => n + w.count, 0);
  const notSent = delivery.failed + delivery.expired;

  return (
    <section className="rounded-panel border border-border bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-semibold">Guest emails</h3>
        <p className="text-xs text-muted-foreground">
          {limits.remaining} of {limits.perDay} left today, across all your events
        </p>
      </div>

      {waiting > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {delivery.waiting.map((w) => (
            <li key={w.reason ?? "next"}>
              {w.count} {w.count === 1 ? "email" : "emails"}: {waitingText(w.reason).toLowerCase()}
            </li>
          ))}
          <li>They go out on their own. You don’t need to send them again.</li>
        </ul>
      )}
      {waiting === 0 && notSent === 0 && (
        <p className="mt-1 text-sm text-muted-foreground">Nothing is waiting to be sent.</p>
      )}

      {waiting + notSent > 0 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-3 text-xs font-semibold underline underline-offset-2"
        >
          {open ? "Hide" : "See who hasn’t been emailed"}
        </button>
      )}
      {open && <Unsent eventId={eventId} />}
    </section>
  );
}

function Unsent({ eventId }: { eventId: string }) {
  const unsent = useQuery({
    queryKey: eventEmailKeys.unsent(eventId),
    queryFn: () => eventEmails.unsent(eventId),
    refetchInterval: 15_000,
  });

  if (unsent.isLoading) return <SkeletonRows count={3} className="mt-3" />;
  if (loadError(unsent) || !unsent.data)
    return (
      <p role="alert" className="mt-3 text-sm text-destructive">
        {describeError(unsent.error, "We couldn’t load this list.")}
      </p>
    );

  const { items, total } = unsent.data;
  return (
    <>
      <ul className="mt-3 max-h-80 divide-y divide-border overflow-y-auto">
        {items.map((m) => (
          <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{m.name ?? m.email}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[m.name && m.email, KIND[m.kind] ?? "Email"].filter(Boolean).join(" · ")}
              </p>
            </div>
            <p className={`text-xs ${m.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
              {outcome(m)}
            </p>
          </li>
        ))}
      </ul>
      {total > items.length && (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing {items.length} of {total}.
        </p>
      )}
    </>
  );
}

function outcome(m: UnsentEmail): string {
  if (m.status === "waiting") return waitingText(m.waitingFor);
  return `${m.status === "expired" ? "Not sent. " : "Failed. "}${m.note ?? ""}`.trim();
}
