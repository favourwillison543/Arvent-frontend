"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addGuest,
  deleteGuest,
  getAllGuests,
  regenerateGuestToken,
  updateGuest,
} from "@/lib/api/guests";
import type { AddGuestInput, GetGuestsParams } from "@/lib/api/guests";
import { describeError } from "@/lib/http/errorMessage";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

export function useGuests(
  eventId: string,
  params?: Omit<GetGuestsParams, "cursor" | "limit">,
) {
  const queryClient = useQueryClient();

  const guestsQuery = useQuery({
    queryKey: ["guests", eventId, params],
    queryFn: () => getAllGuests(eventId, params),
    enabled: !!eventId,
  });

  const addMutation = useMutation({
    mutationFn: (data: AddGuestInput) =>
      addGuest(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["guests", eventId],
      });
      queryClient.invalidateQueries({
        queryKey: ["attendance", eventId],
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      guestId,
      data,
    }: {
      guestId: string;
      data: Parameters<typeof updateGuest>[2];
    }) => updateGuest(eventId, guestId, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["guests", eventId],
      });
      queryClient.invalidateQueries({
        queryKey: ["attendance", eventId],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (guestId: string) =>
      deleteGuest(eventId, guestId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["guests", eventId],
      });
      queryClient.invalidateQueries({
        queryKey: ["attendance", eventId],
      });
    },
  });

  const regenerateTokenMutation = useMutation({
    mutationFn: (guestId: string) =>
      regenerateGuestToken(eventId, guestId),
  });

  const error = loadError(guestsQuery);

  return {
    guests: guestsQuery.data?.items ?? [],
    /** Event-wide totals from the API (RSVP submissions vs people attending). */
    summary: guestsQuery.data?.summary,
    isLoading: isFirstLoad(guestsQuery),
    error,
    /** Ready-to-show sentence for the guest tables. */
    errorMessage: error
      ? describeError(error, "We couldn't load the guest list.")
      : undefined,

    addGuest: addMutation.mutateAsync,
    updateGuest: updateMutation.mutateAsync,
    deleteGuest: deleteMutation.mutateAsync,
    regenerateGuestToken: regenerateTokenMutation.mutateAsync,
    refetch: guestsQuery.refetch,

    isAdding: addMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isRegeneratingToken: regenerateTokenMutation.isPending,
  };
}