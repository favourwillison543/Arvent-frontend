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
