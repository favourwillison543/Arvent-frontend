"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { momentKeys, resolveMomentPhoto } from "@/hooks/useMoments";
import { planKeys } from "@/hooks/usePlan";
import {
  changeMomentStatus,
  createPublicMoment,
  getLinkableEvents,
  getMyMoment,
  updateMoment,
  type MomentLifecycleAction,
} from "@/lib/api/moments";
import type { CreateMomentInput, MomentKind } from "@/lib/types/moment";
import { loadError } from "@/lib/http/queryState";

const mineKey = (id: string) => ["moment", "mine", id] as const;

/** One of my Moments in any state (draft, published, archived), for editing. */
export function useMyMoment(id: string | undefined) {
  const query = useQuery({ queryKey: mineKey(id ?? ""), queryFn: () => getMyMoment(id!), enabled: !!id, retry: false });
  return { moment: query.data, loading: query.isLoading, error: loadError(query) };
}

export type SaveMomentInput = { values: CreateMomentInput; status: "draft" | "published"; id?: string };

/**
 * Creates or edits a Moment. A new one is saved as a draft or published; an
 * existing draft can be published in the same step. The photo is uploaded first.
 */
export function useSaveMoment() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({ values, status, id }: SaveMomentInput) => {
      const input = { ...values, photo: await resolveMomentPhoto(values.photo) };
      if (!id) return createPublicMoment(input, status);
      const saved = await updateMoment(id, input);
      return status === "published" && saved.status === "draft" ? changeMomentStatus(id, "publish") : saved;
    },
    onSuccess: (moment) => {
      queryClient.setQueryData(mineKey(moment.id), moment);
      void queryClient.invalidateQueries({ queryKey: momentKeys.all });
      void queryClient.invalidateQueries({ queryKey: momentKeys.detail(moment.id) });
      void queryClient.invalidateQueries({ queryKey: planKeys.me });
    },
  });
  return { save: mutation.mutateAsync, isSaving: mutation.isPending };
}

/** Publish, archive or restore. Archiving never touches a linked event, and vice versa. */
export function useMomentStatus() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: MomentLifecycleAction }) => changeMomentStatus(id, action),
    onSuccess: (moment) => {
      queryClient.setQueryData(mineKey(moment.id), moment);
      void queryClient.invalidateQueries({ queryKey: momentKeys.all });
      void queryClient.invalidateQueries({ queryKey: momentKeys.detail(moment.id) });
      void queryClient.invalidateQueries({ queryKey: planKeys.me });
    },
  });
  return {
    change: mutation.mutateAsync,
    pending: mutation.isPending ? mutation.variables : undefined,
  };
}

/** The events a Moment of this type may link to. Announcement and Milestone take none. */
export function useLinkableEvents(kind: MomentKind, linkable: boolean) {
  const { isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: ["moments", "linkable-events", kind],
    queryFn: () => getLinkableEvents(kind),
    enabled: isAuthenticated && linkable,
    staleTime: 60_000,
  });
  return { events: query.data?.items ?? [], loading: query.isLoading && linkable, error: loadError(query) };
}
