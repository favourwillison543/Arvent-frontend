"use client";

import Link from "next/link";
import { Ticket } from "lucide-react";

import type { ArrivalStatus, Guest } from "@/lib/types/guest";
import Button from "@/components/ui/Button";
import { ArrivalUpdate } from "./ArrivalUpdate";
import { passHref } from "./GuestPass";

const LABELS: Record<NonNullable<Guest["rsvpStatus"]>, string> = {
  going: "You’re going",
  maybe: "You’re undecided",
  not_going: "You can’t make it",
  pending_approval: "Your request is waiting for approval",
  waitlisted: "You’re on the waitlist",
};

/**
 * The guest's saved answer and the two follow-ups that only make sense once
 * they've replied: the host's reconfirmation question and the arrival update.
 *
 * It is drawn inside the floating chat box (`GuestStatusDock`), so it has no
 * card of its own: the box supplies the event's glass, and everything here uses
 * the event's theme variables.
 */
export function GuestStatusCard({
  guest,
  onReconfirm,
  onArrival,
  busy = false,
  passLink = "",
  variant = "panel",
}: {
  guest: Guest;
  /** `true` = still coming, `false` = can no longer attend. */
  onReconfirm: (attending: boolean) => Promise<unknown>;
  onArrival: (status: ArrivalStatus | null) => Promise<unknown>;
  busy?: boolean;
  /** The guest's own link; the card offers their pass from it. */
  passLink?: string;
  /** `panel` = bare, inside another surface; `dock` = standalone glass card. */
  variant?: "panel" | "dock";
}) {
  const docked = variant === "dock";

  // `null` = the host added this guest but they have not answered yet.
  const label = guest.rsvpStatus ? LABELS[guest.rsvpStatus] : "The host is expecting you";
  const asked = guest.reconfirmationStatus === "asked";
  const extra = guest.additionalGuestCount;
  const pass = passLink ? passHref(passLink) : "";

  return (
    <div
      className={
        docked
          ? "ev-panel rounded-[18px] p-3 pr-8 text-[color:var(--ink)]"
          : "text-[color:var(--ink)]"
      }
    >
      <p className="font-display text-sm font-bold leading-snug">{label}</p>

      {guest.rsvpStatus === "going" && (
        <p className="ev-muted mt-0.5 text-xs">
          {extra > 0
            ? `You + ${extra} ${extra === 1 ? "guest" : "guests"} · party of ${1 + extra}`
            : "Just you"}
        </p>
      )}

      {asked && guest.rsvpStatus !== "not_going" && (
        <div className="mt-2">
          <p className="text-xs">The host asked: will you still be attending?</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button type="button" size="sm" disabled={busy} onClick={() => void onReconfirm(true)}>
              Yes, I’ll be there
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void onReconfirm(false)}
            >
              I can no longer attend
            </Button>
          </div>
        </div>
      )}

      {guest.reconfirmationStatus === "confirmed" && (
        <p className="ev-muted mt-1.5 text-xs">You reconfirmed. Thank you!</p>
      )}

      <ArrivalUpdate guest={guest} busy={busy} onChange={onArrival} />

      {pass && (
        <Link
          href={pass}
          className="mt-2.5 inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition hover:opacity-80"
          style={{
            borderColor: "var(--line)",
            background: "var(--ev-surface)",
            color: "var(--ink)",
          }}
        >
          <Ticket aria-hidden className="size-3.5" />
          View my pass
        </Link>
      )}
    </div>
  );
}

/** Kept as its own name for any file that still imports it. */
export function RSVPStatus(props: {
  guest: Guest;
  onReconfirm: (attending: boolean) => Promise<unknown>;
  onArrival: (status: ArrivalStatus | null) => Promise<unknown>;
  busy?: boolean;
  passLink?: string;
}) {
  return <GuestStatusCard {...props} variant="panel" />;
}