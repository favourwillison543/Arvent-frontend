/**
 * The event, in the vocabulary of **PRD v2.2** — the contract the deployed API
 * serves (`GET /docs-yaml`), and the one this app was built against.
 *
 * This file was temporarily rewritten on 17 Nov to match an older deployment
 * that spoke PRD v1.1 (`title`, `eventType`, `startAt`, `location`). That
 * deployment has been replaced; the API now validates the fields below, field
 * for field, and `PATCH /events/{id}/publish` exists again.
 *
 * The DTO whitelist *rejects* unknown keys instead of ignoring them, so a
 * near-miss is a 400 rather than a silently dropped field: this file is the
 * single place the names are allowed to live.
 */

export type EventStatus = "draft" | "published" | "cancelled";

/** The eight exact values of PRD §3.3. No `owambe`, no `house_party`. */
export type EventType =
  | "birthday"
  | "party"
  | "wedding"
  | "ceremony"
  | "dinner"
  | "conference"
  | "meetup"
  | "other";

export type EventVisibility = "public" | "private";

export type RsvpAccess = "open" | "request" | "managed";

export type MemoriesAccess = "invitees" | "public";

/**
 * `CreateEventInput` (PRD §4.1), which is also the body of `CreateEventDto`.
 *
 * Required: `name`, `type`, `date`, `programStartTime`, `venueName`,
 * `location`, `visibility`, `rsvpAccess`. Everything else is optional and may
 * be omitted — but not sent as `null` unless the contract says nullable.
 */
export type CreateEventInput = {
  /** 1–140 characters. */
  name: string;
  type: EventType;
  /** ≤5000 characters. */
  description?: string;
  /** The `imageUrl` returned by `POST /uploads/event-image`. Never a data URL. */
  imageUrl?: string | null;
  /** `YYYY-MM-DD`, stored exactly as sent. */
  date: string;
  /** `HH:mm`, e.g. `17:30`. */
  doorsOpenTime?: string | null;
  /** `HH:mm`, e.g. `18:00`. */
  programStartTime: string;
  /** `HH:mm`; earlier than the start = ends the next day. */
  programEndTime?: string | null;
  /** IANA name, e.g. `Africa/Lagos`. */
  timezone?: string;
  /** Venue or short place name. 1–200 characters. Optional for online events. */
  venueName?: string;
  /** Street address / directions. 1–500 characters. Optional for online events. */
  location?: string;
  landmark?: string | null;
  mapsUrl?: string | null;
  /** The city, for the Discover filter. Omitted = inferred from `location`. */
  city?: string | null;
  state?: string | null;
  /** ISO 3166-1 alpha-2, e.g. `NG`. */
  country?: string | null;
  visibility: EventVisibility;
  rsvpAccess: RsvpAccess;
  /** Total seats including additional guests. Omit for the 30 included; more must be bought. */
  capacity?: number;
  /** How many "plus ones" each guest may bring. 0–20. */
  maxAdditionalGuests?: number;
  waitlistEnabled?: boolean;
  dressCode?: string | null;
  /**
   * Invitation design, stored verbatim (`themeId`, `posterId`, `fontId`,
   * `effectId`, `rsvpStyleId`, `rsvpMode`, `rsvpGoing`, `rsvpMaybe`, `rsvpNo`,
   * `background`, `themeImage`, …). Unknown keys are kept.
   */
  eventColors?: Record<string, string> | null;
  /**
   * The guest pass and door list look (`{ themeId, mode }`), set in event
   * settings. `null` = follow the invitation design.
   */
  passStyle?: PassStyle | null;
  format?: EventFormat;
  onlinePlatform?: OnlinePlatform | null;
  /** Private: only going guests and ticket holders see these, once released. */
  onlineJoinUrl?: string | null;
  onlineJoinInstructions?: string | null;
  onlineJoinPassword?: string | null;
  /** null = not released; now or a past time = guests can see the details. */
  onlineAccessReleaseAt?: string | null;
  /** Free RSVP (default) or paid tickets. Fixed once a draft has guests or orders. */
  admissionMethod?: AdmissionMethod;
  memoriesEnabled?: boolean;
  memoriesAccess?: MemoriesAccess;
  memoriesStorageLimitBytes?: number;
  memoriesPhotoLimit?: number;
  memoriesPhotosPerGuest?: 1 | 2;
  /** Extension: ISO instant at which RSVPs close. */
  rsvpDeadline?: string | null;
  /** Extension: show "N going" on the public page. */
  showGuestCount?: boolean;
};

/**
 * `UpdateEventDto` (PRD §4.2): `Partial<CreateEventInput>`. Omitted fields are
 * left unchanged; `null` is only allowed on the nullable ones.
 */
export type UpdateEventInput = Partial<CreateEventInput> & {
  /** Extension: allow setting `capacity` below the seats already confirmed. */
  confirmOverCapacity?: boolean;
};

export type AdmissionMethod = "free_rsvp" | "paid_tickets";

export type EventFormat = "in_person" | "online" | "hybrid";
export type OnlinePlatform = "zoom" | "google_meet" | "microsoft_teams" | "youtube_live" | "custom";

/** The organiser's copy of the private joining details (online and hybrid only). */
export type OnlineDetails = {
  joinUrl: string | null;
  instructions: string | null;
  password: string | null;
  accessReleaseAt: string | null;
  released: boolean;
};

/** The organizer's own look for the guest pass and door list. */
export type PassStyle = {
  /** A theme from the invitation catalogue. */
  themeId?: string;
  mode?: "light" | "dark";
  /** A font from the invitation catalogue, for the ticket's name and title. */
  fontId?: string;
  /** #rrggbb: the ticket's stripe and type label. */
  accent?: string;
  /** "classic" card, or "stub" with a tear-off edge. */
  layout?: "classic" | "stub";
  /** "show" puts the event image across the top of each ticket. */
  poster?: "show" | "hide";
  /** One line printed on every ticket (dress code, entry note). Max 140. */
  note?: string;
};

/** `PATCH /events/{id}/cancel`, the extension next to `/publish`. */
export type CancelEventInput = {
  /** Shown to visitors. */
  reason?: string | null;
};

/** The `Event` response type, field for field (PRD §3.3). */
export type Event = {
  id: string;
  organizerId: string;
  status: EventStatus;
  name: string;
  type: EventType;
  description: string;
  imageUrl: string | null;
  date: string;
  doorsOpenTime: string | null;
  programStartTime: string;
  programEndTime?: string | null;
  timezone: string;
  venueName: string;
  location: string;
  landmark: string | null;
  mapsUrl: string | null;
  visibility: EventVisibility;
  rsvpAccess: RsvpAccess;
  capacity: number | null;
  maxAdditionalGuests: number;
  waitlistEnabled: boolean;
  dressCode: string | null;
  eventColors: Record<string, string> | null;
  passStyle?: PassStyle | null;
  admissionMethod?: AdmissionMethod;
  format?: EventFormat;
  onlinePlatform?: OnlinePlatform | null;
  /** Organiser views only; `null` for in-person events. */
  online?: OnlineDetails | null;
  /** Organiser views only: included and bought seats (§3). */
  capacityAllowance?: {
    includedSeats: number;
    purchasedSeats: number;
    authorisedCapacity: number;
  };
  memoriesEnabled?: boolean;
  memoriesAccess?: MemoriesAccess;
  memoriesStorageLimitBytes?: number;
  memoriesPhotoLimit?: number;
  memoriesPhotosPerGuest?: 1 | 2;
  /** Extensions documented by the API (present once set). */
  rsvpDeadline?: string | null;
  showGuestCount?: boolean;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  /** Organiser view: set 24h after the event's date ended. Archived = read-only. */
  archivedAt?: string | null;
  isArchived?: boolean;
  readOnly?: boolean;
  /** Organiser view: the latest reconfirmation round (`0` = never asked). */
  reconfirmation?: { round: number; startedAt: string | null };
  /** Organiser view: live counts. `going` counts RSVPs; `expectedAttendees` counts people. */
  stats?: EventStats;
  slug: string;
  createdAt: string;
  updatedAt: string;
};

export type EventStats = {
  confirmedSeats: number;
  spotsLeft: number | null;
  overCapacityBy: number;
  expectedAttendees?: number;
  additionalGuests?: number;
  rsvpSubmissions?: number;
  going: number;
  maybe: number;
  notGoing: number;
  pendingApproval: number;
  waitlisted: number;
  noResponse: number;
};

/** `GET /public/events/:slug` → `seats`: people, not RSVP rows. */
export type PublicSeats = {
  capacity: number | null;
  taken: number | null;
  remaining: number | null;
  isFull: boolean;
};
