"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addWalkIn,
  checkInGuest,
  getWholeGateList,
  withArrival,
  type GateList,
} from "@/lib/api/gate";
import type {
  CheckInInput,
  WalkInInput,
} from "@/lib/types/gate";
import { describeError } from "@/lib/http/errorMessage";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

/**
 * The door list and the two things a door person does to it.
 *
 * Identity is the httpOnly gate cookie set by `POST /gate/session`; the
 * organiser's own session works on the same calls. Nothing here sends a token
 * header — the contract has none.
 *
 * Check-ins and walk-ins carry an `Idempotency-Key`, generated per intent, so a
 * retried tap on a bad mobile connection never counts anybody twice.
 */
export function useGateList(
  eventId: string,
  search?: string,
  options?: { enabled?: boolean },
) {
  const queryClient = useQueryClient();
  const enabled = !!eventId && (options?.enabled ?? true);

  const gateListQuery = useQuery({
    queryKey: ["gate-list", eventId, search],
    queryFn: () => getWholeGateList(eventId, { search }),
    enabled,
    // Keep the list up while a search for the same event loads, so the search
    // box is not swapped for a loading screen between two letters.
    placeholderData: (previous, query) =>
      query?.queryKey[1] === eventId ? previous : undefined,
  });

  const refresh = (arrival = false) => {
    // Past one page, reading everybody again after every arrival would be many
    // requests a tap. Those lists are marked stale and read on the next visit.
    const long = arrival && (gateListQuery.data?.guests.length ?? 0) > 100;
    const refetchType = long ? "none" : "active";

    void queryClient.invalidateQueries({ queryKey: ["gate-list", eventId], refetchType });
    void queryClient.invalidateQueries({ queryKey: ["attendance", eventId] });
    void queryClient.invalidateQueries({ queryKey: ["guests", eventId], refetchType });
  };

  const checkInMutation = useMutation({
    mutationFn: ({
      guestId,
      data,
    }: {
      guestId: string;
      data: CheckInInput;
    }) => checkInGuest(eventId, guestId, data, crypto.randomUUID()),

    onSuccess: ({ guest }) => {
      queryClient.setQueriesData<GateList>(
        { queryKey: ["gate-list", eventId] },
        (list) => list && guest && withArrival(list, guest),
      );
      refresh(true);
    },
  });

  const walkInMutation = useMutation({
    mutationFn: (data: WalkInInput) =>
      addWalkIn(eventId, data, crypto.randomUUID()),

    onSuccess: () => refresh(),
  });

  const error = loadError(gateListQuery);

  return {
    // `getGateList` guarded the `guests` array itself, so the door screen can
    // trust this one.
    guests: gateListQuery.data?.guests ?? [],
    event: gateListQuery.data?.event,
    attendance: gateListQuery.data?.attendance,
    isLoading: isFirstLoad(gateListQuery),
    error,
    /** Ready-to-show sentence for the door screen. */
    errorMessage: error
      ? describeError(
          error,
          "We couldn't load the door list. Pull to refresh.",
        )
      : undefined,

    checkIn: checkInMutation.mutateAsync,
    addWalkIn: walkInMutation.mutateAsync,
    refetch: gateListQuery.refetch,

    isCheckingIn: checkInMutation.isPending,
    isAddingWalkIn: walkInMutation.isPending,
  };
}
