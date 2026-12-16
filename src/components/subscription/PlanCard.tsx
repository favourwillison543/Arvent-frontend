import { Check, Minus } from "lucide-react";
import type { ReactNode } from "react";

import { CARD_TITLE, EYEBROW } from "@/components/ui/type";
import { naira } from "@/lib/api/billing";
import type { PlanCatalogEntry, PlanFeature } from "@/lib/api/plans";

import { CAPACITY_NOTE, CUSTOMISABLE_MEMORIES_NOTE, FEATURE_LABEL, INCLUDED_EVERYWHERE } from "./format";

const FEATURES = Object.keys(FEATURE_LABEL) as PlanFeature[];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-border py-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * One plan: price, allowances and features, always in the same rows and order,
 * so plans compare side by side or top to bottom on a phone. The action goes in
 * `children`. Prices come from the API, never from here.
 */
export default function PlanCard({
  plan,
  highlighted = false,
  badge,
  children,
}: {
  plan: PlanCatalogEntry;
  highlighted?: boolean;
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`plan-${plan.id}`}
      className={`flex flex-col rounded-sheet border bg-surface p-5 text-left sm:p-6 ${highlighted ? "border-foreground" : "border-border"}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`plan-${plan.id}`} className={CARD_TITLE}>
          {plan.name}
        </h3>
        {badge && <span className={EYEBROW}>{badge}</span>}
      </div>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">
        {plan.monthlyPriceKobo === 0 ? "₦0" : naira(plan.monthlyPriceKobo)}
        <span className="ml-1 text-sm font-normal text-muted-foreground">/ month</span>
      </p>

      <dl className="mt-4 flex-1">
        <Row label="New events a month">{plan.monthlyEvents}</Row>
        <Row label="Memories photos per event">{plan.memoriesPhotosPerEvent}</Row>
        {FEATURES.map((f) => (
          <Row key={f} label={FEATURE_LABEL[f]}>
            {plan.features[f] ? (
              <Check className="ml-auto size-4" aria-label="Included" />
            ) : (
              <Minus className="ml-auto size-4 text-muted-foreground" aria-label="Not included" />
            )}
          </Row>
        ))}
      </dl>

      {children}
    </section>
  );
}

/** What every plan includes, listed once under the plans. */
export function IncludedEverywhere() {
  return (
    <div className="mt-5 rounded-sheet border border-border p-5 text-left sm:p-6">
      <p className="text-sm font-semibold">Every plan includes</p>
      <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        {INCLUDED_EVERYWHERE.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
        <p>{CAPACITY_NOTE}</p>
        <p>{CUSTOMISABLE_MEMORIES_NOTE}</p>
      </div>
    </div>
  );
}
