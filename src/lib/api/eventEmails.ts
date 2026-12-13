import { http } from "@/lib/http/client";
import { endpoints } from "@/lib/api/endpoints";

/** What a queued guest email is waiting for. `null` = nothing, it is next in line. */
export type EmailWaitReason =
  | "email_unverified"
  | "organizer_suspended"
  | "event_on_hold"
  | "minute_limit"
  | "daily_limit"
  | "platform_limit"
  | "recipient_limit";

/** The parts of `GET /events/{id}/notifications` this app shows. */
export type EventEmailStatus = {
  delivery: {
    failed: number;
    /** No longer relevant before they could be sent (the event started, the guest left…). */
    expired: number;
    waiting: { reason: EmailWaitReason | null; count: number; nextAttemptAt: string | null }[];
  };
  /** The host's allowance across all their events, over a rolling 24 hours. */
  limits: { perDay: number; perMinute: number; sentLast24h: number; remaining: number; waiting: number };
};

/** One row of `GET /events/{id}/notifications/unsent`. */
export type UnsentEmail = {
  id: string;
  guestId: string | null;
  name: string | null;
  email: string;
  kind: string;
  status: "waiting" | "failed" | "expired";
  waitingFor: EmailWaitReason | null;
  nextAttemptAt: string | null;
  note: string | null;
  queuedAt: string;
};

export const eventEmails = {
  status: (eventId: string) => http.get<EventEmailStatus>(endpoints.events.notifications(eventId)),
  unsent: (eventId: string) =>
    http.get<{ total: number; items: UnsentEmail[] }>(`${endpoints.events.notifications(eventId)}/unsent`),
};
