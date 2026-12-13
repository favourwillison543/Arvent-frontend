/* The event draft: the single shape every create, preview and edit screen mutates. */

import type { EventFormat, EventType, OnlinePlatform } from "@/lib/types/event";
import type { TicketTypeInput } from "@/lib/api/billing";
export type EventDraft = {
  memoriesEnabled: boolean | undefined;
  memoriesAccess: "public" | "invitees" | undefined;
  memoriesStorageLimitBytes: number | undefined;
  memoriesPhotoLimit: number | undefined;
  memoriesPhotosPerGuest: 1 | 2 | undefined;
  title: string;
  eventType: EventType;
  fontId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;
  host: string;
  /** In person, online or both (spec §2). Independent of free or paid. */
  format: EventFormat;
  venue: string;
  address: string;
  /** City for the Discover filter; "" = let the API infer it from the address. */
  city: string;
  description: string;
  posterId: string;
  image: string; // uploaded poster (data URL), "" to use a template
  themeId: string;
  effectId: string;
  visibility: "public" | "private";
  capacity: string; // "" = the 30 included seats
  showGuestList: boolean;
  plusOnes: number;
  requireApproval: boolean;
  askWhatsapp: boolean;
  allowMaybe: boolean;
  rsvpStyleId: string; // preset id, or "custom"
  rsvpMode: "icons" | "emojis";
  rsvpGoing: string;
  rsvpMaybe: string;
  rsvpNo: string;
  background?: string;
themeImage?: string;
  /** New events only: sell paid tickets instead of free RSVP. */
  paidTickets?: boolean;
  /** Online and hybrid only. The link, passcode and notes are private. */
  onlinePlatform: OnlinePlatform | "";
  onlineJoinUrl: string;
  onlineJoinInstructions: string;
  onlineJoinPassword: string;
  /** Show the joining details to going guests now, or hold them back. */
  onlineShare: "now" | "later";
  /** When they were released, if they already were (kept on save). */
  onlineReleasedAt?: string;
  /** Paid events: ticket types to create with the event (sent after it exists). */
  ticketTypes?: TicketTypeInput[];
  /** Editing only: seats already covered (30 included + any bought). Display, never sent. */
  seatsPaidFor?: number;
};


export const onlinePlatforms: [OnlinePlatform, string][] = [
  ["zoom", "Zoom"],
  ["google_meet", "Google Meet"],
  ["microsoft_teams", "Microsoft Teams"],
  ["youtube_live", "YouTube Live"],
  ["custom", "Other link"],
];

export const platformName = (id?: string | null) =>
  onlinePlatforms.find(([value]) => value === id)?.[1] ?? "Online";

export type Update = <K extends keyof EventDraft>(
  key: K,
  value: EventDraft[K],
) => void;

export type Errors = Partial<
  Record<"title" | "date" | "venue" | "description" | "capacity" | "onlinePlatform" | "onlineJoinUrl", string>
>;

export const defaultDraft: EventDraft = {
  title: "",
  eventType: "party",
  fontId: "classic",
  date: "",
  startTime: "18:00",
  endTime: "",
  host: "",
  format: "in_person",
  venue: "",
  address: "",
  city: "",
  description: "",
  // A new event starts light. The dark themes are a choice the host makes once
  // they have seen their own title on the page — not the default they land on.
  posterId: "minimal-ink",
  image: "",
  themeId: "paper",
  effectId: "glow",
  visibility: "public",
  capacity: "",
  showGuestList: true,
  plusOnes: 1,
  requireApproval: false,
  askWhatsapp: false,
  allowMaybe: true,
  rsvpStyleId: "classic",
  rsvpMode: "icons",
  rsvpGoing: "check",
  rsvpMaybe: "clock",
  rsvpNo: "x",
  memoriesEnabled: undefined,
  memoriesAccess: undefined,
  memoriesStorageLimitBytes: undefined,
  memoriesPhotoLimit: undefined,
  memoriesPhotosPerGuest: undefined,
  onlinePlatform: "",
  onlineJoinUrl: "",
  onlineJoinInstructions: "",
  onlineJoinPassword: "",
  onlineShare: "later",
};
