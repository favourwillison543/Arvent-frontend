import { http } from "@/lib/http/client";
import { endpoints } from "@/lib/api/endpoints";

export type InboxKind =
  | "rsvp_submitted"
  | "rsvp_changed"
  | "reconfirmation_answered"
  | "event_archived"
  | "plan_limit_reached"
  /** A guest said they are on the way or running late. */
  | "guest_arrival"
  /** A buyer's bank is disputing a payment, or has settled it. */
  | "payment_dispute";

/** One organiser notification (`GET /notifications`). */
export type InboxItem = {
  id: string;
  kind: InboxKind;
  title: string;
  body: string;
  eventId: string | null;
  /** Deep-link ids: `guestId`, `slug`, `limit`, … */
  data: Record<string, unknown>;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type InboxPage = {
  items: InboxItem[];
  nextCursor: string | null;
  unreadCount: number;
};

export function getInbox(params: { cursor?: string; unread?: boolean } = {}) {
  const query = new URLSearchParams();

  if (params.cursor) query.set("cursor", params.cursor);
  if (params.unread) query.set("unread", "true");

  const path = `${endpoints.inbox.list}${query.size ? `?${query}` : ""}`;

  return http.get<InboxPage>(path);
}

export async function getUnreadCount() {
  return (await http.get<{ unreadCount: number }>(endpoints.inbox.unreadCount)).unreadCount;
}

export function markInboxItem(id: string, read: boolean) {
  return http.patch<{ unreadCount: number }>(endpoints.inbox.item(id), { read });
}

export function markAllInboxRead() {
  return http.post<{ unreadCount: number }>(endpoints.inbox.readAll);
}
