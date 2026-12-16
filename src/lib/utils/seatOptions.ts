/**
 * Guest capacity is bought for one event, never part of a plan. Every event
 * includes 30 seats and can be raised to 50, 100 or any number above. The API prices
 * and enforces it; these are only for words on a form that has no event yet.
 */
export const FREE_SEATS = 30;
export const SEAT_OPTIONS = [50, 100] as const;
export const LARGEST_OPTION = 100;
export const MAX_SEATS = 100_000;
export const SEAT_PRICE_KOBO = 10_000;

/** The capacity to buy so that `wanted` people fit, or `null` when none is needed or it is past the limit. */
export function seatOptionFor(wanted: number, owned: number): number | null {
  if (!(wanted > owned)) return null;
  return SEAT_OPTIONS.find((total) => total >= wanted) ?? (Number.isInteger(wanted) && wanted <= MAX_SEATS ? wanted : null);
}
