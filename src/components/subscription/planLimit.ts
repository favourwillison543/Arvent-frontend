import { ApiError } from "@/lib/http/errors";

/** The API refused a new event because this period's allowance is used up. */
export const isEventLimitError = (cause: unknown): boolean =>
  cause instanceof ApiError && cause.code === "PLAN_LIMIT_REACHED";

/** A toast action that takes the organiser to the plans page. */
export const seePlansAction = (go: (href: string) => void) => ({
  label: "See plans",
  onClick: () => go("/settings/plan"),
});
