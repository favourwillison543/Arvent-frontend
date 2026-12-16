"use client";

import type { EventDraft } from "@/components/create-event/draft";
import TicketCard from "@/components/tickets/TicketCard";
import type { PassStyle } from "@/lib/types/event";
import type { GuestRsvpStatus } from "@/lib/types/guest";
import { PASS_STATUS_LABEL, PASS_STATUS_NOTE, guestReference } from "@/lib/utils/pass";

/**
 * A guest pass: the same card as a paid ticket, in the same event colours, with
 * a pass's words. Only a guest who is going is told "Admit"; anyone else reads
 * their own answer there.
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
  draft,
  style,
  download = false,
}: {
  eventName: string;
  guestName: string;
  date: string;
  time: string;
  venue?: string;
  address?: string;
  status: GuestRsvpStatus;
  /** The guest's id, used for the printed reference when the API sent none. */
  guestId: string;
  /** The API's own pass reference (`MHAM-NX81`) — what the door will look for. */
  reference?: string;
  /** Seats this pass covers, including the guest. */
  partyOf: number;
  /** The invitation, for its theme, poster, picture and font. */
  draft: Pick<EventDraft, "image" | "themeId" | "posterId" | "fontId">;
  /** The organiser's ticket look, when they chose one. */
  style?: PassStyle | null;
  download?: boolean;
}) {
  const going = status === "going";

  return (
    <div data-pass-sheet>
      <TicketCard
        kind="pass"
        eventName={eventName}
        typeName="Guest pass"
        holderName={guestName}
        reference={reference || guestReference(guestId)}
        status={PASS_STATUS_LABEL[status]}
        admit={!going ? "Not confirmed" : partyOf > 1 ? `Admit ${partyOf}` : "Admit one"}
        when={[date || "Date to be announced", time].filter(Boolean).join(" · ")}
        where={[venue, address].filter(Boolean).join(", ") || "Venue to be announced"}
        image={draft.image || null}
        themeId={draft.themeId}
        posterId={draft.posterId}
        fontId={draft.fontId}
        style={style}
        download={download && going}
      />
      <p className="ev-muted mt-3 text-sm">{PASS_STATUS_NOTE[status]}</p>
    </div>
  );
}
