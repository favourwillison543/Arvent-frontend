"use client";

import { RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import Panel from "@/components/ui/Panel";
import SectionHeader from "@/components/ui/SectionHeader";
import { READING_BODY } from "@/components/ui/Container";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { usePlan, usePlanCatalog, usePlanCheckout } from "@/hooks/usePlan";
import { naira } from "@/lib/api/billing";
import type { PaidPlanId, PlanCatalogEntry } from "@/lib/api/plans";
import { describeError } from "@/lib/http/errorMessage";

import CurrentPlan from "./CurrentPlan";
import PlanChangeDialog from "./PlanChangeDialog";
import PlanComparison from "./PlanComparison";
import type { PlanAction } from "./planActions";
import PurchaseNotice from "./PurchaseNotice";

type Choice = { plan: PlanCatalogEntry; action: PlanAction };

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Panel className="text-center">
      <p className="font-display text-lg font-bold">We couldn’t load your plan</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Check your connection and try again.</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden /> Try again
      </Button>
    </Panel>
  );
}

/** `/settings/plan`: what you're on, what you've used, and what each plan gives. */
export default function PlanPage() {
  const purchaseId = useSearchParams().get("purchase") ?? "";
  const me = usePlan();
  const catalog = usePlanCatalog();
  const { checkout, isStarting, startingPlan } = usePlanCheckout();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [error, setError] = useState("");

  const loading = me.loading || catalog.loading;
  const failed = me.error || catalog.error;

  const confirm = async () => {
    if (!choice || choice.plan.id === "free") return;
    setError("");
    try {
      await checkout(choice.plan.id as PaidPlanId); // leaves the page for checkout
    } catch (cause) {
      setError(describeError(cause, "We couldn’t start the payment. Please try again."));
    }
  };

  return (
    <main className="min-h-dvh bg-dashboard">
      <PageHeader
        width="narrow"
        eyebrow="Settings"
        title="Your plan"
        description="Plans set how many new events you can create each month and how many Memories photos each one holds. Guest capacity is bought separately for each event, and Moments are always unlimited."
      />

      <div className={`${READING_BODY} mt-7 space-y-5 pb-10`}>
        {purchaseId && <PurchaseNotice purchaseId={purchaseId} />}

        {loading ? (
          <Panel>
            <SkeletonRows count={4} />
          </Panel>
        ) : failed || !me.summary ? (
          <LoadError onRetry={() => void Promise.all([me.refetch(), catalog.refetch()])} />
        ) : (
          <>
            <CurrentPlan summary={me.summary} />

            <section aria-labelledby="compare-plans">
              <SectionHeader
                title={<span id="compare-plans">Compare plans</span>}
                description="Pay a month at a time. Upgrades start straight away; a renewal or a lower plan starts when your current month ends."
              />
              <div className="mt-5">
                {catalog.plans.length === 0 ? (
                  <LoadError onRetry={() => void catalog.refetch()} />
                ) : (
                  <PlanComparison
                    plans={catalog.plans}
                    summary={me.summary}
                    busyPlan={isStarting ? startingPlan : undefined}
                    onChoose={(plan, action) => {
                      setError("");
                      setChoice({ plan, action });
                    }}
                  />
                )}
              </div>
            </section>

            <Panel>
              <SectionHeader
                title="More Memories for one event"
                description="Separate from your plan: a photo pack adds to one event’s gallery only, and stays with it. Buy one from that event’s Memories page."
              />
              <ul className="mt-4 divide-y divide-border text-sm">
                {me.summary.memoriesPacks.map((p) => (
                  <li key={p.code} className="flex items-baseline justify-between py-3">
                    <span>{p.photos} more photos</span>
                    <span className="font-semibold tabular-nums">{naira(p.priceKobo)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        )}
      </div>

      {choice && me.summary && (
        <PlanChangeDialog
          plan={choice.plan}
          action={choice.action}
          summary={me.summary}
          busy={isStarting}
          error={error}
          onConfirm={() => void confirm()}
          onClose={() => !isStarting && setChoice(null)}
        />
      )}
    </main>
  );
}
