import type { Metadata } from "next";

import PageShell from "@/components/landing/PageShell";
import PlanCard, { IncludedEverywhere } from "@/components/subscription/PlanCard";
import Button from "@/components/ui/Button";
import type { PlanCatalogEntry } from "@/lib/api/plans";
import { apiOrigin } from "@/lib/config/api";

export const metadata: Metadata = {
  title: "Plans | Arvent",
  description: "Free, Plus and Pro: how many events you can create each month and how many people and Memories photos each event holds.",
};

/** Prices come from the API, so the page can never show a figure the checkout won't charge. */
async function loadPlans(): Promise<PlanCatalogEntry[] | null> {
  const api = apiOrigin();
  if (!api) return null;
  try {
    const res = await fetch(`${api}/public/plans`, { headers: { accept: "application/json" }, next: { revalidate: 300 } });
    if (!res.ok) return null;
    const body = (await res.json()) as { plans?: PlanCatalogEntry[] };
    return Array.isArray(body.plans) && body.plans.length ? body.plans : null;
  } catch {
    return null;
  }
}

const NOTES = [
  { q: "How does paying work?", a: "Plus and Pro are paid one month at a time. Nothing renews automatically: we email you before your month ends, and if you don’t renew you move back to Free." },
  { q: "Can I change plans?", a: "Upgrading starts straight away with a fresh month. Switching to a lower plan starts when your current month ends." },
  { q: "What counts as an event?", a: "Every event you create in the month, including drafts. Deleting or archiving one doesn’t give the slot back. Your allowance resets each month." },
  { q: "What happens to my events if I move down?", a: "Nothing is deleted or switched off. Each event keeps the people and Memories allowance it was created with." },
  { q: "Are Moments included?", a: "Yes, on every plan, with no limit. Moments never use your event allowance." },
  { q: "Need more room for one event?", a: "Add seats or a photo pack to that event whenever you like. It applies to that event only." },
] as const;

export default async function PlansPage() {
  const plans = await loadPlans();

  return (
    <PageShell
      title="Start free,"
      accent="grow when you need to."
      intro="Every plan has the full guest experience. Paid plans let you create more events each month, host more people and keep more Memories."
      wide
    >
      {plans ? (
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} highlighted={plan.id === "plus"}>
              <Button className="mt-5" fullWidth variant={plan.id === "free" ? "outline" : "primary"} href={plan.id === "free" ? "/create" : "/settings/plan"}>
                {plan.id === "free" ? "Start free" : `Get ${plan.name}`}
              </Button>
            </PlanCard>
          ))}
        </div>
      ) : (
        <div className="rounded-sheet border border-border bg-muted p-8 text-center">
          <p className="font-display text-lg font-bold">Plans are taking a moment to load</p>
          <p className="mt-1 text-sm text-muted-foreground">Refresh the page, or start free and compare plans from your settings.</p>
          <Button className="mt-4" href="/create">Start free</Button>
        </div>
      )}

      <IncludedEverywhere />

      <dl className="mt-12 grid gap-x-8 gap-y-6 text-left sm:grid-cols-2">
        {NOTES.map((n) => (
          <div key={n.q}>
            <dt className="font-display text-base font-bold">{n.q}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{n.a}</dd>
          </div>
        ))}
      </dl>
    </PageShell>
  );
}
