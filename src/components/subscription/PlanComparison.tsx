import Button from "@/components/ui/Button";
import type { PlanCatalogEntry, PlanId, PlanSummary } from "@/lib/api/plans";

import PlanCard, { IncludedEverywhere } from "./PlanCard";
import { ACTION_LABEL, planAction, type PlanAction } from "./planActions";

/** The signed-in comparison: each card says what choosing it would do for you. */
export default function PlanComparison({
  plans,
  summary,
  busyPlan,
  onChoose,
}: {
  plans: PlanCatalogEntry[];
  summary: PlanSummary;
  busyPlan?: PlanId;
  onChoose: (plan: PlanCatalogEntry, action: PlanAction) => void;
}) {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const action = planAction(summary, plan.id);
          const isCurrent = summary.plan === plan.id;
          const disabled = action.kind === "current" || action.kind === "unavailable";

          return (
            <PlanCard key={plan.id} plan={plan} highlighted={isCurrent} badge={isCurrent ? "Your plan" : undefined}>
              <Button
                className="mt-5"
                fullWidth
                variant={action.kind === "upgrade" || action.kind === "start" ? "primary" : "outline"}
                disabled={disabled || (busyPlan !== undefined && busyPlan !== plan.id)}
                onClick={() => onChoose(plan, action)}
              >
                {busyPlan === plan.id ? "Opening checkout…" : ACTION_LABEL[action.kind]}
              </Button>
              {action.kind === "unavailable" && (
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{action.reason}</p>
              )}
            </PlanCard>
          );
        })}
      </div>
      <IncludedEverywhere />
    </div>
  );
}
