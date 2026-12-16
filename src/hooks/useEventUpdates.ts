"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createUpdate, deleteUpdate, getUpdates, updateUpdate } from "@/lib/api/updates";
import type {
  CreateEventUpdateInput,
  UpdateEventUpdateInput,
} from "@/lib/types/update";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

export const eventUpdateKeys = {
  forEvent: (eventId: string) => ["event-updates", eventId] as const,
};

export function useEventUpdates(eventId: string) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: eventUpdateKeys.forEvent(eventId),
    queryFn: () => getUpdates(eventId),
  });
  const refresh = () => client.invalidateQueries({ queryKey: eventUpdateKeys.forEvent(eventId) });
  const create = useMutation({
    mutationFn: (data: CreateEventUpdateInput) => createUpdate(eventId, data),
    onSuccess: () => {
      // An important update is emailed, so the guest email queue changes too.
      void client.invalidateQueries({ queryKey: ["event-emails", eventId] });
      return refresh();
    },
  });
  const edit = useMutation({
    mutationFn: ({ id, ...data }: { id: string } & UpdateEventUpdateInput) =>
      updateUpdate(eventId, id, data),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => deleteUpdate(eventId, id), onSuccess: refresh });
  return {
    updates: query.data?.items ?? [], isLoading: isFirstLoad(query), error: loadError(query),
    refetch: query.refetch,
    createUpdate: create.mutateAsync, updateUpdate: edit.mutateAsync, deleteUpdate: remove.mutate,
    isCreating: create.isPending, isUpdating: edit.isPending, isDeleting: remove.isPending,
  };
}
