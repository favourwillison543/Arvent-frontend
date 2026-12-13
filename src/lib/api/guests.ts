import { http } from "@/lib/http/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Guest, GuestRsvpStatus } from "@/lib/types/guest";
import { asPage } from "@/lib/utils/list";


/** `ListGuestsQueryDto` — the API rejects any other query key. */
export type GetGuestsParams = {
  /** An RSVP status, or `no_response` / `checked_in` / `walk_in`. */
  status?: string;
  reconfirmation?: "not_asked" | "asked" | "confirmed" | "changed";
  arrival?: "on_the_way" | "running_late" | "none";
  /** Name, email, phone or pass reference. */
  q?: string;
  cursor?: string;
  /** 1–100 (API default 50). */
  limit?: number;
};

/** Event-wide totals the list endpoint sends beside each page. */
export type GuestListSummary = {
  guestRecords: number;
  /** Guests who answered (any status). */
  rsvpSubmissions: number;
  going: number;
  /** People expected: going guests plus everyone they bring. */
  expectedAttendees: number;
  additionalGuests: number;
};

/**
 * `CreateGuestDto` / `UpdateGuestDto` (v2.2). `name` is the only required field.
 *
 * Seats are granted two ways and the API accepts both: `additionalGuestCount`
 * (how many companions this guest is bringing) and `seatLimit` (the ceiling
 * this person may bring; `null` = the event's `maxAdditionalGuests`).
 */
export type AddGuestInput = {
  /** 1–120 characters. */
  name: string;
  email?: string | null;
  phone?: string | null;
  rsvpStatus?: GuestRsvpStatus | null;
  /** 0–50. */
  additionalGuestCount?: number;
  /** 0–50; `null` = the event's `maxAdditionalGuests`. */
  seatLimit?: number | null;
  /** ≤1000 characters. Private organiser note. */
  note?: string | null;
};

/** `UpdateGuestDto`: the same keys, all optional. */
export type UpdateOrganizerGuestInput = Partial<AddGuestInput>;

export async function getGuests(
  eventId: string,
  params: GetGuestsParams = {},
) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  const path = `${endpoints.events.guests(eventId)}${query ? `?${query}` : ""}`;
  const body = await http.get<unknown>(path);

  // Cursor-paginated: `{ items, nextCursor, summary }`. An empty guest list and an
  // unread envelope must not look the same to the organiser.
  return {
    ...asPage<Guest>(body, `GET ${path}`),
    summary: (body as { summary?: GuestListSummary } | null)?.summary,
  };
}

/** Safety stop for runaway pagination (100 × 100 = 10,000 guests). */
const MAX_PAGES = 100;

/**
 * Every guest of an event, following `nextCursor`. The API returns at most 100
 * per page, so the dashboard's counts used to stop at the first page (50).
 */
export async function getAllGuests(eventId: string, params: Omit<GetGuestsParams, "cursor" | "limit"> = {}) {
  const items: Guest[] = [];
  let cursor: string | undefined;
  let summary: GuestListSummary | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await getGuests(eventId, { ...params, limit: 100, cursor });

    items.push(...result.items);
    summary ??= result.summary;
    if (!result.nextCursor) break;
    cursor = result.nextCursor;
  }

  return { items, summary };
}

export function addGuest(
  eventId: string,
  data: AddGuestInput,
) {
  return http.post<Guest>(endpoints.events.guests(eventId), data);
}

export function updateGuest(
  eventId: string,
  guestId: string,
  data: UpdateOrganizerGuestInput,
) {
  return http.patch<Guest>(
    endpoints.events.guest(eventId, guestId),
    data,
  );
}

export function deleteGuest(
  eventId: string,
  guestId: string,
) {
  return http.delete<void>(
    endpoints.events.guest(eventId, guestId),
  );
}

export function regenerateGuestToken(
  eventId: string,
  guestId: string,
) {
  return http.post<{ guestToken: string; manageUrl: string }>(
    endpoints.events.regenerateGuestToken(eventId, guestId),
  );
}
