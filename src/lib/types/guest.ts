export type GuestRsvpStatus =
  | "going"
  | "maybe"
  | "not_going"
  | "pending_approval"
  | "waitlisted";

export type GuestSource =
  | "link"
  | "import"
  | "organizer"
  | "walk_in"
  | "rsvp"
  /** Paid-ticket holder: managed by the order, read-only in the guest list. */
  | "ticket";

export type ReconfirmationStatus =
  | "not_asked"
  | "asked"
  | "confirmed"
  | "changed";

export type CheckedInByType = "organizer" | "gate";

/** What the guest last said about getting there. Never a check-in. */
export type ArrivalStatus = "on_the_way" | "running_late";

export type GuestArrival = {
  status: ArrivalStatus | null;
  updatedAt: string | null;
};

/**
 * A guest, as the API returns it.
 *
 * Verified against a real `GET /events/{id}/guests` body on 19 Nov 2026 (the
 * deployed v2.2 API). The checked-in number is `checkedInSeats` — a seat count,
 * because arrivals are partial (PRD §7); `checkedInCount` is kept optional only
 * so older cached bodies keep typing.
 */
export type Guest = {
  id: string;
  eventId: string;
  name: string;
  email: string | null;
  phone: string | null;
  /** `null` = invited, no response yet. */
  rsvpStatus: GuestRsvpStatus | null;
  additionalGuestCount: number;
  /** In person or online (hybrid events let the guest choose). */
  attendanceMode?: AttendanceMode | null;
  /** The ceiling this person may bring. */
  seatLimit: number;
  /** 1 + additionalGuestCount. */
  seats?: number;
  reconfirmationStatus: ReconfirmationStatus;
  reconfirmedAt: string | null;
  /** Seats that have actually arrived. */
  checkedInSeats?: number;
  /** @deprecated Not returned by the v2.2 API; read `checkedInSeats`. */
  checkedInCount?: number;
  checkedInAt: string | null;
  consent: boolean;
  consentAt: string | null;
  source?: GuestSource;
  note?: string | null;
  capacityOverride?: boolean;
  customSeatLimit?: boolean;
  requestDecision?: string | null;
  selfServiceAvailable?: boolean;
  /** The reference the pass and the door use (`6VFP-NM7M`). */
  passReference?: string;
  /** Here through a paid ticket: the place belongs to the order, so there is no RSVP to change. */
  hasTicket?: boolean;
  respondedAt?: string | null;
  /** 1 + additionalGuestCount: the guest and everyone they bring. */
  partySize?: number;
  /** `partySize` when going, else 0. Summing it gives the expected attendance. */
  attendingPeople?: number;
  bringingGuests?: boolean;
  /** The RSVP they had when asked to reconfirm (the "original response"). */
  reconfirmationOriginalRsvpStatus?: GuestRsvpStatus | null;
  arrival?: GuestArrival;
  /** Guest's own view: "You're going" etc., and whether they have answered. */
  responseLabel?: string | null;
  hasResponded?: boolean;
  reconfirmationRequested?: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * `SubmitRsvpDto` (PRD §6.2).
 *
 * A guest-submitted RSVP must carry a name, at least one of email or phone, the
 * status, and a deliberately given consent — `consent` is **required and must
 * be true**; the API rejects the request without it.
 *
 * `emailConsent` is the separate "email me updates" opt-in: `true` = explicit
 * opt-in, `false` = essential emails only, omitted = opted in for this event.
 */
export type SubmitRsvpInput = {
  /** 1–120 characters. */
  name: string;
  email?: string;
  phone?: string;
  rsvpStatus: "going" | "maybe" | "not_going";
  /** Only valid for "going"; at most the event's `maxAdditionalGuests`. */
  additionalGuestCount?: number;
  /** Hybrid events only: how this guest will attend. */
  attendanceMode?: AttendanceMode;
  /** The consent checkbox. Must be `true`. */
  consent: boolean;
  /** "Email me updates and reminders about this event". */
  emailConsent?: boolean;
};

/**
 * `UpdateOwnRsvpDto`. No `email`: the guest is already identified by their session
 * or link, so the API does not take the address again.
 */
export type AttendanceMode = "in_person" | "online";

export type UpdateRsvpInput = {
  rsvpStatus?: "going" | "maybe" | "not_going";
  additionalGuestCount?: number;
  attendanceMode?: AttendanceMode;
  name?: string;
  phone?: string | null;
};


/**
 * `POST /public/events/{slug}/rsvp`, as the deployed API answers it.
 *
 * Verified against a live 201 on 20 Nov 2026: the body is `{ guest,
 * guestTokenExpiresAt }`. `manageUrl`/`guestToken`/`attendance` belong to an
 * older shape of this endpoint and are kept optional so a link they *do* carry
 * still works — but nothing may require them, because in cookie mode the guest
 * identity is the cookie the same response sets, not a token in the body. The
 * pass link is then read from `GET /public/guest/pass`, which is the one
 * endpoint that returns it.
 */
export type RsvpResponse = {
  guest: Guest;
  guestToken?: string;
  manageUrl?: string;
  /** When the guest cookie this response set stops being accepted. */
  guestTokenExpiresAt?: string;
  attendance?: {
    capacity: number | null;
    confirmedSeats: number;
    remainingSeats: number | null;
  };
};