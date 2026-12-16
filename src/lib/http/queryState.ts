import { isTemporaryError } from "./errors";

type QueryLike = {
  isPending: boolean;
  fetchStatus: "fetching" | "paused" | "idle";
};

/**
 * The failure a screen should show *instead of* its content.
 *
 * React Query keeps the last good data when a background refetch fails, and sets
 * `error` beside it. Checking `error` first threw that data away. A refusal
 * (401, 403, 404…) is still returned: that answer is about the data itself.
 */
export function loadError<E>(query: { data?: unknown; error: E }): E | null {
  return query.data !== undefined && isTemporaryError(query.error) ? null : query.error;
}

/**
 * Still waiting for the first answer. React Query pauses a query while the
 * browser is offline and `isLoading` is then false, which read as "empty".
 */
export function isFirstLoad(query: Pick<QueryLike, "isPending" | "fetchStatus">): boolean {
  return query.isPending && query.fetchStatus !== "idle";
}
