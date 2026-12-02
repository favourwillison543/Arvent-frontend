"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { getMyPlan } from "@/lib/api/plans";

const MB = 1024 * 1024;

/**
 * The free plan's Memories caps, used until the API answers (or when signed out):
 * the API enforces the same numbers, so the form never offers what it would refuse.
 */
export const FREE_MEMORIES_CAPS = { maxStorageBytes: 500 * MB, maxPhotos: 20 as number | null };

/** The organiser's plan limits. Validation runs on both sides; this is the frontend half. */
export function usePlan() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({ queryKey: ["plan", "me"], queryFn: getMyPlan, enabled: isAuthenticated, staleTime: 60_000 });
  const limits = query.data?.limits;

  return {
    plan: query.data?.plan ?? "free",
    memoriesCaps: limits
      ? { maxStorageBytes: limits.memoriesStorageBytes, maxPhotos: limits.memoriesPhotosPerEvent }
      : FREE_MEMORIES_CAPS,
    summary: query.data,
  };
}
