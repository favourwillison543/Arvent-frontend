import { toast } from "sonner";

import { usage } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

/**
 * Sends the organiser to Paystack for extra seats or a Memories pack. The API
 * prices it and applies it only after the payment is verified; Paystack returns
 * to `/events/:id/usage/complete`. `false` when checkout could not start (the
 * reason is already on screen as a toast).
 */
async function go(start: () => Promise<{ authorizationUrl: string }>, fallback: string) {
  try {
    const { authorizationUrl } = await start();
    window.location.assign(authorizationUrl);
    return true;
  } catch (cause) {
    toast.error(describeError(cause, fallback));
    return false;
  }
}

export function checkoutSeats(eventId: string, targetCapacity: number) {
  return go(
    () => usage.buyCapacity(eventId, targetCapacity),
    "We couldn’t start payment for the extra seats. You can add them from the event dashboard.",
  );
}

export function checkoutPhotos(eventId: string, packCode: string) {
  return go(
    () => usage.buyMemories(eventId, packCode),
    "We couldn’t start payment for the photo pack. Please try again.",
  );
}
