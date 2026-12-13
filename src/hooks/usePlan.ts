"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useAuth } from "@/hooks/useAuth";
import {
  getMyPlan,
  getPlanCatalog,
  getPlanPurchase,
  startPlanCheckout,
  type PaidPlanId,
} from "@/lib/api/plans";

export const planKeys = {
  me: ["plan", "me"] as const,
  catalog: ["plan", "catalog"] as const,
  purchase: (id: string) => ["plan", "purchase", id] as const,
};

/** The organiser's plan, period and usage. The API enforces every limit; this only shows them. */
export function usePlan() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({ queryKey: planKeys.me, queryFn: getMyPlan, enabled: isAuthenticated, staleTime: 30_000 });

  return {
    summary: query.data,
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/** Free, Plus and Pro with their prices and allowances, as the API defines them. */
export function usePlanCatalog() {
  const query = useQuery({ queryKey: planKeys.catalog, queryFn: getPlanCatalog, staleTime: 5 * 60_000 });

  return {
    plans: query.data?.plans ?? [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/** Starts Paystack checkout for one month of a paid plan and leaves the page for it. */
export function usePlanCheckout() {
  const mutation = useMutation({
    mutationFn: (plan: PaidPlanId) => startPlanCheckout(plan),
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });

  return { checkout: mutation.mutateAsync, isStarting: mutation.isPending, startingPlan: mutation.variables };
}

/** About 90 seconds of checks after returning from Paystack; the webhook still applies a later payment. */
const MAX_CHECKS = 36;

export function usePlanPurchase(id: string) {
  const queryClient = useQueryClient();
  const [startedAt] = useState(() => Date.now());
  const query = useQuery({
    queryKey: planKeys.purchase(id),
    queryFn: async () => {
      const res = await getPlanPurchase(id);
      if (res.purchase.status === "fulfilled") void queryClient.invalidateQueries({ queryKey: planKeys.me });
      return res;
    },
    enabled: !!id,
    refetchInterval: (q) => {
      const status = q.state.data?.purchase.status;
      if (status && status !== "pending") return false;
      return q.state.dataUpdateCount >= MAX_CHECKS ? false : 2500;
    },
  });

  return {
    purchase: query.data?.purchase,
    error: query.error,
    // Polling stops after MAX_CHECKS × 2.5 s; past that, say so instead of spinning forever.
    gaveUp: query.data?.purchase.status === "pending" && query.dataUpdatedAt - startedAt >= (MAX_CHECKS - 1) * 2500,
  };
}
