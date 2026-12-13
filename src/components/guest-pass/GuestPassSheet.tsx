import { Check, Clock, HelpCircle, X } from "lucide-react";

import { fonts } from "@/components/create-event/themes";
import type { PassStyle } from "@/lib/types/event";
import type { GuestRsvpStatus } from "@/lib/types/guest";
import {
  PASS_STATUS_LABEL,
  PASS_STATUS_NOTE,
  guestReference,
} from "@/lib/utils/pass";

function StatusMark({ status }: { status: GuestRsvpStatus }) {
  const label = PASS_STATUS_LABEL[status];

  if (status === "going") {
    return (
      <span
        role="img"
        aria-label={label}
        title={label}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-status-going/35 bg-status-going/12 text-status-going"
      >
        <Check aria-hidden className="size-3.5" strokeWidth={2.75} />
      </span>
    );
  }

  if (status === "not_going") {
    return (
      <span
        role="img"
        aria-label={label}
        title={label}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-status-declined/35 bg-status-declined/12 text-status-declined"
      >
        <X aria-hidden className="size-3.5" strokeWidth={2.75} />
      </span>
    );
  }

  const PendingGlyph = status === "maybe" ? HelpCircle : Clock;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-[color:var(--line)] bg-[color:var(--ev-surface)] text-[color:var(--soft)]"
    >
      <PendingGlyph aria-hidden className="size-3.5" strokeWidth={2.25} />
    </span>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The pass itself, ticket-sized: drawn in the event's pass theme (from the
 * page around it) with the organiser's ticket look on top — font, accent
 * colour and note — so a guest pass and a paid ticket read as one family.
 */
export default function GuestPassSheet({
  eventName,
  guestName,
  date,
  time,
  venue,
  address,
  status,
  guestId,
  reference,
  partyOf,
  style,
}: {
  eventName: string;
  guestName: string;
  date: string;
  time: string;
  venue: string;
  address?: string;
  status: GuestRsvpStatus;
  /** The guest's id, used for the printed reference when the API sent none. */
  guestId: string;
  /** The API's own pass reference (`MHAM-NX81`) — what the door will look for. */
  reference?: string;
  /** Seats this pass covers, including the guest. */
  partyOf: number;
  /** The organiser's ticket look: font, accent and note. */
  style?: PassStyle | null;
}) {
  const printed = reference || guestReference(guestId);
  const showParty = status === "going" && partyOf > 1;
  const font =
    fonts.find((f) => f.id === style?.fontId)?.className ??
    "font-display font-medium";
  const accent =
    style?.accent && HEX.test(style.accent) ? style.accent : undefined;

  return (
    <section
      data-pass-sheet
      aria-label={`Guest pass for ${guestName}`}
      className="print-sheet ev-panel mx-auto w-full max-w-sm overflow-hidden rounded-[var(--ev-r-md)]"
    >
      {accent && (
        <div aria-hidden className="h-1.5" style={{ background: accent }} />
      )}
      <div
        className="m-2.5 rounded-[calc(var(--ev-r-md)-6px)] border px-5 py-5"
        style={{ borderColor: "var(--line)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className="ev-rsvp-label"
              style={accent ? { color: accent } : undefined}
            >
              Guest pass
            </p>
            <h1 className={`mt-1 break-words text-xl leading-tight ${font}`}>
              {eventName}
            </h1>
          </div>
          <StatusMark status={status} />
        </div>

        <div className="mt-3 space-y-0.5 text-sm">
          <p className="font-medium">
            {date || "Date to be announced"}
            {time ? ` · ${time}` : ""}
          </p>
          <p className="ev-muted text-xs leading-relaxed">
            {venue || "Venue to be announced"}
            {address ? ` — ${address}` : ""}
          </p>
        </div>

        <div
          data-pass-tint
          className="mt-4 flex items-end justify-between gap-4 rounded-[var(--ev-r-sm)] border px-4 py-3"
          style={{
            borderColor: "var(--line)",
            background: `color-mix(in srgb, ${accent ?? "var(--brand)"} 12%, transparent)`,
          }}
        >
          <div className="min-w-0">
            <p className="ev-rsvp-label">Prepared for</p>
            <p className={`mt-0.5 break-words text-lg leading-snug ${font}`}>
              {guestName}
            </p>
            <p className="ev-muted text-xs">
              {showParty
                ? `Admit party of ${partyOf}`
                : PASS_STATUS_NOTE[status]}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="ev-rsvp-label">Reference</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.12em] tabular-nums">
              {printed}
            </p>
          </div>
        </div>
        {style?.note && (
          <p className="mt-3 text-xs font-semibold">{style.note}</p>
        )}
      </div>
    </section>
  );
}
