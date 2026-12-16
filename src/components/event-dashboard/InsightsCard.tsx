"use client";

import { useQuery } from "@tanstack/react-query";

import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { attendance } from "@/lib/api/billing";
import { loadError } from "@/lib/http/queryState";

const pct = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";

/**
 * The organiser's numbers for one event (§15.1): who saw the invitation, who
 * answered, who reconfirmed, who came. Counts only, from the API.
 */
export default function InsightsCard({ eventId }: { eventId: string }) {
  const q = useQuery({ queryKey: ["attendance", eventId], queryFn: () => attendance(eventId) });
  const a = q.data;

  const rows: { label: string; value: string | number; hint?: string }[] = a
    ? [
        ...(a.pageViews
          ? [
              { label: "Invitation views", value: a.pageViews.total },
              { label: "Unique visitors", value: a.pageViews.uniqueVisitors, hint: "estimated" },
            ]
          : []),
        {
          label: "Responded",
          value: a.rsvpSubmissions,
          hint: `${pct(a.rsvpSubmissions, a.totalGuestRecords)} of ${a.totalGuestRecords}`,
        },
        { label: "People expected", value: a.expectedAttendees },
        ...(a.reconfirmation.asked + a.reconfirmation.confirmed + a.reconfirmation.changed > 0
          ? [
              {
                label: "Reconfirmed",
                value: a.reconfirmation.confirmed,
                hint: `${a.reconfirmation.asked} waiting`,
              },
            ]
          : []),
        ...(a.format !== "online"
          ? [
              {
                label: "Checked in",
                value: a.checkedIn.seats,
                hint: pct(a.checkedIn.seats, a.expectedAttendees),
              },
            ]
          : []),
        ...(a.online ? [{ label: "Joined online", value: a.online.joined }] : []),
        ...(a.walkIns.guests > 0 ? [{ label: "Walk-ins", value: a.walkIns.seats }] : []),
        ...(a.tickets
          ? [
              { label: "Tickets sold", value: a.tickets.active + a.tickets.refundPending + (a.tickets.disputed ?? 0) },
              ...(a.tickets.disputed ? [{ label: "On hold (disputed)", value: a.tickets.disputed }] : []),
              ...(a.tickets.refunded > 0 ? [{ label: "Refunded", value: a.tickets.refunded }] : []),
            ]
          : []),
      ]
    : [];

  return (
    <section className="rounded-sheet border border-border bg-surface p-5 sm:p-6">
      <SectionHeader align="start" eyebrow="Insights" title="How it’s going" />
      {q.isLoading ? (
        <SkeletonRows count={3} className="mt-4" />
      ) : loadError(q) || !a ? (
        <p className="mt-4 text-sm text-muted-foreground">Insights aren’t available right now.</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          {rows.map((r) => (
            <div key={r.label} className="min-w-0">
              <dt className="truncate text-2xs font-semibold text-muted-foreground">{r.label}</dt>
              <dd className="font-display text-xl font-bold leading-tight tabular-nums">
                {r.value}
                {r.hint && (
                  <span className="ml-1.5 font-sans text-2xs font-medium text-muted-foreground">
                    {r.hint}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
