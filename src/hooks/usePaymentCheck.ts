import { useQuery, useQueryClient } from "@tanstack/react-query";

import { isRefused, nextCheck, outOfChecks } from "@/lib/http/paymentCheck";

/**
 * Reads a purchase until it settles. A failed check never hides an answer that
 * already arrived, and is only reported as `refused` when asking again is
 * pointless. Used by every page Paystack returns to.
 */
export function usePaymentCheck<T>({
  queryKey,
  queryFn,
  enabled,
  settled,
}: {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  enabled: boolean;
  settled: (data: T) => boolean;
}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn,
    enabled,
    refetchInterval: (q) =>
      nextCheck(
        q.state,
        q.state.data !== undefined && settled(q.state.data as T),
      ),
  });

  const { data, error, isFetching, refetch } = query;
  const done = data !== undefined && settled(data);

  return {
    data,
    /** The refusal, when there is nothing else to show. */
    refused: data === undefined && isRefused(error) ? error : null,
    /** Still no answer after about 90 seconds; reading `isFetching` re-renders on the last check. */
    gaveUp:
      !done && !isFetching && outOfChecks(queryClient.getQueryState(queryKey)),
    checkAgain: () => void refetch(),
  };
}
