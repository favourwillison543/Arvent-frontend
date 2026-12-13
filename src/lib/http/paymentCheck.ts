import { statusOf } from "./errors";

/**
 * Checking a payment after Paystack sends someone back.
 *
 * The API re-verifies on each read and its webhook applies a later payment, so a
 * dropped connection, a busy server or a rate limit says nothing about the
 * payment: those are asked again. Only a refusal ends the checks early.
 */
const EVERY_MS = 2500;
/** About 90 seconds. */
const MAX_CHECKS = 36;

export type CheckState = {
  dataUpdateCount: number;
  errorUpdateCount: number;
  error: unknown;
};

/** A 4xx other than "too slow" and "too many": asking again won't change it. */
export function isRefused(error: unknown): boolean {
  const status = statusOf(error);
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

export function outOfChecks(state: CheckState | undefined): boolean {
  return (
    !!state && state.dataUpdateCount + state.errorUpdateCount >= MAX_CHECKS
  );
}

/** When to ask again, or `false` to stop. */
export function nextCheck(state: CheckState, settled: boolean): number | false {
  if (settled || isRefused(state.error) || outOfChecks(state)) return false;
  return EVERY_MS;
}
