
"use client";

import { useState } from "react";
import { useReconfirmation } from "@/hooks/useReconfirmation";
import type { RosterGroup, RosterGuest } from "@/lib/types/reconfirmation";
import { Avatar } from "@/components/ui/Avatar";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { waitingText } from "@/components/event-dashboard/GuestEmailStatus";

const GROUPS: { id: RosterGroup; title: string; empty: string }[] = [
  { id: "confirmed", title: "Still coming", empty: "No guests have reconfirmed yet." },
  { id: "declined", title: "Can't attend", empty: "No guests have dropped out." },
  { id: "waiting", title: "Awaiting response", empty: "Everyone asked has responded." },
  { id: "notAsked", title: "Not asked", empty: "Everyone going has been asked." },
];

const RSVP_LABEL: Record<string, string> = {
  going: "Going",
  maybe: "Maybe",
  not_going: "Can't go",
  pending_approval: "Pending",
  waitlisted: "Waitlist",
};

const ARRIVAL_LABEL: Record<string, string> = {
  on_the_way: "On the way",
  running_late: "Running late",
};

function deliveryLabel(guest: RosterGuest) {
  const delivery = guest.emailDelivery;

  if (!delivery) {
    return guest.reconfirmationStatus === "not_asked"
      ? null
      : { text: "Not emailed", failed: false };
  }

  if (delivery.status === "sent") return { text: "Email sent", failed: false };
  if (delivery.status === "failed") return { text: "Email failed", failed: true };
  if (delivery.status === "expired") return { text: "Email not sent", failed: true };

  return {
    text: delivery.waitingFor ? waitingText(delivery.waitingFor) : "Sending email…",
    failed: false,
  };
}

function Row({ guest }: { guest: RosterGuest }) {
  const original = guest.originalRsvpStatus
    ? RSVP_LABEL[guest.originalRsvpStatus]
    : null;

  const delivery = deliveryLabel(guest);

  const details = [
    original && `Originally ${original.toLowerCase()}`,
    guest.additionalGuestCount > 0 &&
      `+${guest.additionalGuestCount} guest${guest.additionalGuestCount > 1 ? "s" : ""}`,
    guest.arrival.status && ARRIVAL_LABEL[guest.arrival.status],
  ].filter(Boolean);

  return (
    <li className="flex min-w-0 items-center gap-3 py-3.5">
      <Avatar name={guest.name} size={40} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {guest.name}
        </p>

        {details.length > 0 && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {details.join(" · ")}
          </p>
        )}
      </div>

      {delivery && (
        <span
          title={delivery.failed ? guest.emailDelivery?.error ?? undefined : undefined}
          className={[
            "shrink-0 text-xs",
            delivery.failed ? "font-medium text-destructive" : "text-muted-foreground",
          ].join(" ")}
        >
          {delivery.text}
        </span>
      )}
    </li>
  );
}

export function ReconfirmationList({ eventId }: { eventId: string }) {
  const { roster, isLoadingRoster, rosterError } = useReconfirmation(eventId);
  const [activeGroup, setActiveGroup] = useState<RosterGroup>("confirmed");

  if (isLoadingRoster) {
    return <SkeletonRows count={4} className="py-2" />;
  }

  if (rosterError || !roster) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {rosterError ?? "We couldn't load the guests' answers."}
      </p>
    );
  }

  const active = GROUPS.find((group) => group.id === activeGroup)!;
  const guests = roster.groups[activeGroup] ?? [];

  return (
    <section className="min-w-0">
      <div className="border-b border-border">
        <div className="flex gap-5 overflow-x-auto">
          {GROUPS.map((group) => {
            const count = roster.groups[group.id]?.length ?? 0;
            const selected = activeGroup === group.id;

            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveGroup(group.id)}
                aria-pressed={selected}
                className={[
                  "relative flex shrink-0 items-center gap-2 py-3 text-sm transition-colors",
                  selected
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                ].join(" ")}
              >
                {group.title}
                <span
                  className={[
                    "text-xs tabular-nums",
                    selected ? "text-foreground" : "text-muted-foreground",
                  ].join(" ")}
                >
                  {count}
                </span>

                {selected && (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 bg-foreground" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4">
        <div className="mb-1 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">{active.title}</h3>
          <span className="text-xs text-muted-foreground">
            {guests.length} {guests.length === 1 ? "guest" : "guests"}
          </span>
        </div>

        {guests.length > 0 ? (
          <ul className="divide-y divide-border">
            {guests.map((guest) => (
              <Row key={guest.guestId} guest={guest} />
            ))}
          </ul>
        ) : (
          <p className="py-8 text-sm text-muted-foreground">
            {active.empty}
          </p>
        )}
      </div>
    </section>
  );
}

/** Compact counts for the event overview. */
export function ReconfirmationSummary({ eventId }: { eventId: string }) {
  const { roster, isLoadingRoster } = useReconfirmation(eventId);

  if (isLoadingRoster) return <SkeletonRows count={1} className="py-2" />;
  if (!roster) return null;

  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-3">
      {GROUPS.map((group) => (
        <div key={group.id} className="flex items-baseline gap-2">
          <dd className="font-display text-2xl font-bold tabular-nums text-foreground">
            {roster.groups[group.id]?.length ?? 0}
          </dd>
          <dt className="text-xs text-muted-foreground">{group.title}</dt>
        </div>
      ))}
    </dl>
  );
}
