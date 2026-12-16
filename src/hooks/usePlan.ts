"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { usePaymentCheck } from "@/hooks/usePaymentCheck";
import {
  getMyPlan,
  getPlanCatalog,
  getPlanPurchase,
  startPlanCheckout,
  type PaidPlanId,
} from "@/lib/api/plans";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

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
    loading: isFirstLoad(query),
    error: loadError(query),
    refetch: query.refetch,
  };
}

/** Free, Plus and Pro with their prices and allowances, as the API defines them. */
export function usePlanCatalog() {
  const query = useQuery({ queryKey: planKeys.catalog, queryFn: getPlanCatalog, staleTime: 5 * 60_000 });

  return {
    plans: query.data?.plans ?? [],
    loading: isFirstLoad(query),
    error: loadError(query),
    refetch: query.refetch,
  };
}

/** Starts Paystack checkout for one month of a paid plan and leaves the page for it. */
export function usePlanCheckout() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (plan: PaidPlanId) => startPlanCheckout(plan),
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
    // Already paid for, or changed elsewhere: show the plan as it is now.
    onError: () => void queryClient.invalidateQueries({ queryKey: planKeys.me }),
  });

  return { checkout: mutation.mutateAsync, isStarting: mutation.isPending, startingPlan: mutation.variables };
}

export function usePlanPurchase(id: string) {
  const queryClient = useQueryClient();
  const check = usePaymentCheck({
    queryKey: planKeys.purchase(id),
    queryFn: async () => {
      const res = await getPlanPurchase(id);
      if (res.purchase.status === "fulfilled") void queryClient.invalidateQueries({ queryKey: planKeys.me });
      return res;
    },
    enabled: !!id,
    settled: (d) => d.purchase.status !== "pending",
  });

  return {
    purchase: check.data?.purchase,
    error: check.refused,
    gaveUp: check.gaveUp,
  };
}
