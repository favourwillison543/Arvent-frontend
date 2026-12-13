import { useQuery } from "@tanstack/react-query";
import { checkout, type SaleState } from "@/lib/api/billing";

export const UNAVAILABLE: Partial<Record<SaleState, string>> = {
  not_started: "Not on sale yet",
  ended: "Sales ended",
  sold_out: "Sold out",
};

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export const publicTypesKey = (slug: string) =>
  ["public-ticket-types", slug] as const;

export function usePublicTypes(slug: string) {
  return useQuery({
    queryKey: publicTypesKey(slug),
    queryFn: () => checkout.types(slug),
  });
}
