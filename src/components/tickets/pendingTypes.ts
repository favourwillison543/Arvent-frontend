import { seatOptionFor } from "@/lib/utils/seatOptions";
import { ticketing, type TicketTypeInput } from "@/lib/api/billing";

/**
 * Ticket types set up while creating an event, kept on this device until the
 * API accepts them. A type above the event's paid-for seats is refused until
 * the extra seats are bought, so it waits here and the Tickets tab adds it
 * once they are.
 */
const key = (eventId: string) => `arvent:pending-ticket-types:${eventId}`;

export function savePending(eventId: string, types: TicketTypeInput[]) {
  try {
    if (types.length) localStorage.setItem(key(eventId), JSON.stringify(types));
    else localStorage.removeItem(key(eventId));
  } catch {
    /* storage unavailable: the organiser adds them on the Tickets tab */
  }
}

export function loadPending(eventId: string): TicketTypeInput[] {
  try {
    const raw = localStorage.getItem(key(eventId));
    return raw ? (JSON.parse(raw) as TicketTypeInput[]) : [];
  } catch {
    return [];
  }
}

const withoutName = (eventId: string, name: string) =>
  loadPending(eventId).filter(
    (t) => t.name.toLowerCase() !== name.toLowerCase(),
  );

/** Keeps one more type waiting for seats. The same name replaces the earlier try. */
export function addPending(eventId: string, type: TicketTypeInput) {
  savePending(eventId, [...withoutName(eventId, type.name), type]);
}

/** Saved by hand after all: it must not be added a second time. */
export function dropPending(eventId: string, name: string) {
  savePending(eventId, withoutName(eventId, name));
}

/**
 * The total seats the event must have for `extra` more tickets, or `null` when
 * buying wouldn't help: the event already owns enough seats (its own guest limit
 * is what is set too low), or it would need more than an event can hold.
 */
export function seatsNeeded(
  capacity: { committedSeats: number; authorisedCapacity: number },
  extra: number,
): number | null {
  const total = capacity.committedSeats + extra;
  return seatOptionFor(total, capacity.authorisedCapacity) ? total : null;
}

/** Creates what it can, in order; keeps the rest. Returns how many were added. */
export async function applyPending(
  eventId: string,
): Promise<{ added: number; left: number }> {
  const pending = loadPending(eventId);
  const left: TicketTypeInput[] = [];
  let added = 0;
  for (const type of pending) {
    try {
      await ticketing.createType(eventId, type);
      added += 1;
    } catch {
      left.push(type);
    }
  }
  savePending(eventId, left);
  return { added, left: left.length };
}
