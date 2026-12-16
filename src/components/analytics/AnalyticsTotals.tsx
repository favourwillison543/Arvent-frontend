import Panel from "@/components/ui/Panel";
import { naira } from "@/lib/api/billing";
import type { CrossEventAnalytics } from "@/lib/api/analytics";

type Line = [label: string, value: string];

/** The same figures as the comparison, added up, grouped by what they are about. */
export default function AnalyticsTotals({ data }: { data: CrossEventAnalytics }) {
  const t = data.totals;
  const n = (value: number) => value.toLocaleString("en-NG");
  const sellsTickets = t.ticketsSold > 0 || data.events.some((e) => e.sellsTickets);

  const groups: { title: string; lines: Line[] }[] = [
    {
      title: "Events",
      lines: [
        ["Total", n(t.events)],
        ["Published", n(t.published)],
        ["Drafts", n(t.drafts)],
        ...(t.cancelled > 0 ? ([["Cancelled", n(t.cancelled)]] as Line[]) : []),
      ],
    },
    {
      title: "Invitations",
      lines: [
        ["Page views", n(t.pageViews)],
        ["Invited guests", n(t.invitedGuests)],
        ["Attending", n(t.attendingRsvps)],
        ["Declined", n(t.declinedRsvps)],
      ],
    },
    {
      title: "On the day",
      lines: [
        ["People checked in", n(t.checkedInPeople)],
        ...(sellsTickets
          ? ([
              ["Tickets sold", n(t.ticketsSold)],
              ["Ticket revenue", naira(t.ticketRevenueKobo)],
            ] as Line[])
          : []),
      ],
    },
  ];
  if (sellsTickets) groups[2].title = "Attendance and tickets";

  return (
    <Panel>
      <div className="grid gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
        {groups.map((group, i) => (
          <section key={group.title} className={i ? "md:pl-6" : ""} aria-label={group.title}>
            <div className={i < 2 ? "md:pr-6" : ""}>
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <dl className="mt-2">
                {group.lines.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-display text-lg font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        ))}
      </div>
    </Panel>
  );
}
