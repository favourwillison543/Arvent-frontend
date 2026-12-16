import Link from "next/link";

import { usePages } from "@/components/ui/DataTable";
import { naira } from "@/lib/api/billing";
import type { EventAnalytics, EventFigures } from "@/lib/api/analytics";

import { COLUMNS, sortEvents, type SortKey } from "./compare";

const STATUS = { draft: "Draft", published: "Published", cancelled: "Cancelled" } as const;

const day = (iso: string | null) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "No date yet";

/** Free events show a dash for tickets, so "none sold" and "not for sale" stay different. */
function figure(event: EventAnalytics, column: (typeof COLUMNS)[number]) {
  const value = event[column.key];
  if (column.tickets && !event.sellsTickets && value === 0) return "–";
  return column.money ? naira(value) : value.toLocaleString("en-NG");
}

const statusOf = (event: EventAnalytics) => `${STATUS[event.status]}${event.archived ? " · Archived" : ""}`;

/** The sorted column carries a bar, so the gap between events is seen and not only read. */
function Share({ value, most }: { value: number; most: number }) {
  return (
    <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
      <span
        className="ml-auto block h-full rounded-full bg-foreground"
        style={{ width: `${most > 0 ? Math.round((value / most) * 100) : 0}%` }}
      />
    </span>
  );
}

/**
 * One row per event, the same figures in the same order, sorted by whichever
 * column is being compared. On a phone each event becomes a short list.
 */
export default function EventComparison({
  events,
  sort,
  onSort,
}: {
  events: EventAnalytics[];
  sort: SortKey;
  onSort: (key: SortKey) => void;
}) {
  const columns = COLUMNS.filter((c) => !c.tickets || events.some((e) => e.sellsTickets || e[c.key] > 0));
  const { rows, pager } = usePages("Events", sortEvents(events, sort), 10);
  const most = sort === "date" ? 0 : Math.max(0, ...events.map((e) => e[sort as keyof EventFigures]));

  return (
    <>
    <div className="rounded-panel border border-border bg-surface">
      <ul className="divide-y divide-border text-sm lg:hidden">
        {rows.map((event) => (
          <li key={event.id} className="px-4 py-4">
            <Link href={`/events/${event.id}`} className="font-semibold underline-offset-4 hover:underline">
              {event.name || "Untitled event"}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {day(event.date)} · {statusOf(event)}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
              {columns.map((column) => (
                <div key={column.key} className={`${sort === column.key ? "font-semibold" : ""} ${column.money ? "col-span-2" : ""}`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className={sort === column.key ? "" : "text-muted-foreground"}>{column.label}</dt>
                    <dd className="whitespace-nowrap tabular-nums">{figure(event, column)}</dd>
                  </div>
                  {sort === column.key && <Share value={event[column.key]} most={most} />}
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <SortHeader label="Event" active={sort === "date"} onSort={() => onSort("date")} first />
              <th scope="col" className="px-3 py-3 text-left font-semibold">
                Status
              </th>
              {columns.map((c) => (
                <SortHeader key={c.key} label={c.label} active={sort === c.key} onSort={() => onSort(c.key)} />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((event) => (
              <tr key={event.id}>
                <th scope="row" className="max-w-72 px-4 py-3 text-left font-semibold">
                  <Link href={`/events/${event.id}`} className="block truncate underline-offset-4 hover:underline">
                    {event.name || "Untitled event"}
                  </Link>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{day(event.date)}</span>
                </th>
                <td className="px-3 py-3 text-muted-foreground">{statusOf(event)}</td>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 py-3 text-right tabular-nums ${sort === column.key ? "font-semibold" : ""}`}
                  >
                    {figure(event, column)}
                    {sort === column.key && <Share value={event[column.key]} most={most} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    {pager}
    </>
  );
}

function SortHeader({
  label,
  active,
  onSort,
  first = false,
}: {
  label: string;
  active: boolean;
  onSort: () => void;
  first?: boolean;
}) {
  return (
    <th
      scope="col"
      aria-sort={active ? "descending" : undefined}
      className={`py-3 font-semibold ${first ? "px-4 text-left" : "px-3 text-right"}`}
    >
      <button
        type="button"
        onClick={onSort}
        title={first ? "Latest first" : `Highest ${label.toLowerCase()} first`}
        className={`whitespace-nowrap transition hover:text-foreground ${active ? "text-foreground underline underline-offset-4" : ""}`}
      >
        {label}
      </button>
    </th>
  );
}
