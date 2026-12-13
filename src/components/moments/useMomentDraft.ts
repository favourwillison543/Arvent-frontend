"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { UseFormReset } from "react-hook-form";

import type { MomentFormValues } from "@/lib/validation/moment";

import { blankMoment, kinds } from "./data";

const MOMENT_DRAFT_KEY = "arvent:moment-create-draft";

const subscribeToNothing = () => () => {};

/** True only after the browser has taken over, so storage reads stay off the server. */
export function useIsHydrated() {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

/**
 * Keeps an unsent NEW Moment across a reload in this tab. The event link is
 * never stored or restored: a Moment is only ever linked by the organiser
 * choosing an event in this editor, never by a leftover from an earlier card.
 */
export function useMomentDraft(values: MomentFormValues, reset: UseFormReset<MomentFormValues>, enabled: boolean) {
  const isHydrated = useIsHydrated();

  useEffect(() => {
    if (!enabled) return;
    try {
      const saved = sessionStorage.getItem(MOMENT_DRAFT_KEY);
      if (!saved) return;
      const { eventId: _ignored, ...parsed } = JSON.parse(saved) as Partial<MomentFormValues>;
      if (parsed.kind && parsed.kind in kinds) reset({ ...blankMoment(parsed.kind), ...parsed, eventId: "" });
    } catch {}
  }, [enabled, reset]);

  useEffect(() => {
    if (!enabled || !isHydrated) return;
    const { eventId: _ignored, ...rest } = values;
    try {
      sessionStorage.setItem(MOMENT_DRAFT_KEY, JSON.stringify(rest));
    } catch {
      try {
        sessionStorage.setItem(MOMENT_DRAFT_KEY, JSON.stringify({ ...rest, photo: "" }));
      } catch {}
    }
  }, [enabled, isHydrated, values]);

  return {
    isHydrated,
    clear: () => {
      try {
        sessionStorage.removeItem(MOMENT_DRAFT_KEY);
      } catch {}
    },
  };
}
