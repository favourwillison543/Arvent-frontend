import { ApiError } from "@/lib/http/errors";
import { describeError } from "@/lib/http/errorMessage";

/**
 * The door's answer when a check-in is refused (spec §12.5): what happened and
 * what to do, in words a gate volunteer can act on.
 */
export function doorErrorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    switch (cause.code) {
      case "TICKET_REFUNDED":
        return "Refunded ticket. Don’t admit this person.";
      case "TICKET_CANCELLED":
        return "Cancelled ticket. Don’t admit this person.";
      case "TICKET_DISPUTED":
        return "Ticket on hold: its payment is being disputed. Don’t admit this person.";
      case "ALREADY_CHECKED_IN":
        return "Already checked in. This pass has been used.";
      case "NOT_FOUND":
        return "Invalid pass: it isn’t on this event’s list.";
      case "GUEST_NOT_ELIGIBLE":
        return "This guest isn’t confirmed for entry.";
      case "SEAT_LIMIT_EXCEEDED":
        return "That’s more people than this pass covers.";
    }
    if (!cause.status) return "No connection. The check-in wasn’t saved. Try again.";
  }
  return describeError(cause, "That check-in didn’t go through. Try again.");
}
