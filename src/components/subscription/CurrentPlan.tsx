import Panel from "@/components/ui/Panel";
import { EYEBROW, SECTION_TITLE } from "@/components/ui/type";
import type { PlanSummary } from "@/lib/api/plans";

import { longDay } from "./format";
import UsageMeter from "./UsageMeter";

const NAME = { free: "Free", plus: "Plus", pro: "Pro" } as const;

function statusLine(s: PlanSummary): string {
  if (s.status === "granted") return "Set up by Arvent. It doesn’t expire.";
  if (s.status === "active" && s.period?.end) {
    return s.queued
      ? `This month ends on ${longDay(s.period.end)}, then ${NAME[s.queued.plan]} starts.`
      : `Paid until ${longDay(s.period.end)}. Plans don’t renew automatically.`;
  }
  if (s.status === "expired" && s.expired) {
    return `Your ${NAME[s.expired.plan]} month ended on ${longDay(s.expired.endedAt)}. Everything you made is still here.`;
  }
  return "Free forever. Upgrade whenever you need more.";
}

/**
 * The plan you're on and the three separate counts: events this period
 * (limited), what each new event holds (people and Memories photos, fixed per
 * event), and Moments (no limit).
 */
export default function CurrentPlan({ summary }: { summary: PlanSummary }) {
  const { events, peoplePerNewEvent: people } = summary;
  const reachedNote =
    events.remaining === 0
      ? `You’ve used this period’s events. New ones open on ${longDay(events.resetsAt)}${summary.plan === "pro" ? "" : ", or upgrade now"}. Existing events keep working.`
      : `Resets on ${longDay(events.resetsAt)}. Drafts and archived events count; deleting one doesn’t give it back.`;

  return (
    <Panel>
      <p className={EYEBROW}>Current plan</p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={SECTION_TITLE}>{NAME[summary.plan]}</h2>
        {summary.status === "expired" && (
          <span className="text-xs font-semibold text-muted-foreground">Paid plan ended</span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{statusLine(summary)}</p>

      <div className="mt-6 border-t border-border pt-6">
        <UsageMeter label="New events this period" used={events.used} limit={events.limit} unit="events" note={reachedNote} />
      </div>

      <dl className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
        {people !== undefined && (
          <div>
            <dt className="text-sm font-semibold">People per new event</dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              {people} people. Need more for one event? Add seats to that event.
            </dd>
          </div>
        )}
        <div>
          <dt className="text-sm font-semibold">Memories per new event</dt>
          <dd className="mt-1 text-sm text-muted-foreground">
            {summary.memoriesPhotosPerNewEvent} photos. Each event keeps the allowance it was created with, and has its own count.
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold">Moments</dt>
          <dd className="mt-1 text-sm text-muted-foreground">
            {summary.moments.count} made. Moments have no limit and don’t use your events.
          </dd>
        </div>
      </dl>
    </Panel>
  );
}
