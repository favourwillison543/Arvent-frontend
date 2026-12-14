"use client";

import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { usePlan } from "@/hooks/usePlan";

import { longDay } from "./format";
import UsageMeter from "./UsageMeter";

const NAME = { free: "Free", plus: "Plus", pro: "Pro" } as const;

/** The Settings summary of your plan; the full comparison lives at /settings/plan. */
export default function PlanSettingsSection() {
  const { summary, loading, error } = usePlan();

  return (
    <section id="plan" className="scroll-mt-6 rounded-panel border border-border bg-surface p-5 sm:p-7">
      <SectionHeader
        title="Plan"
        description={summary ? `You’re on ${NAME[summary.plan]}.` : "Your plan and this month’s events."}
        actions={
          <Button href="/settings/plan" variant="outline" size="sm">
            {summary?.plan === "free" ? "See plans" : "Manage plan"}
          </Button>
        }
      />
      <div className="mt-6">
        {loading ? (
          <SkeletonRows count={2} />
        ) : error || !summary ? (
          <p className="text-sm text-muted-foreground">We couldn’t load your plan right now.</p>
        ) : (
          <>
            <UsageMeter
              label="New events this period"
              used={summary.events.used}
              limit={summary.events.limit}
              unit="events"
              note={`Resets on ${longDay(summary.events.resetsAt)}.`}
            />
            <p className="mt-4 text-sm text-muted-foreground">
              Each new event holds{" "}
              {summary.peoplePerNewEvent !== undefined && `${summary.peoplePerNewEvent} people and `}
              {summary.memoriesPhotosPerNewEvent} Memories photos.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
