"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { HOME_WRAP } from "@/components/event-dashboard/gutters";
import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import DateField from "@/components/ui/DateField";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeader from "@/components/ui/SectionHeader";
import Select from "@/components/ui/Select";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { getCrossEventAnalytics, type AnalyticsRange } from "@/lib/api/analytics";
import { describeError } from "@/lib/http/errorMessage";

import AnalyticsTotals from "./AnalyticsTotals";
import { COLUMNS, PRESETS, presetRange, sameRange, type SortKey } from "./compare";
import EventComparison from "./EventComparison";
import { isFirstLoad, loadError } from "@/lib/http/queryState";

const FIELD = "min-h-11 rounded-field border border-border bg-surface px-3.5 text-sm sm:min-h-9";

/** `/analytics`: how the organiser's events did, together and next to each other. */
export default function CrossEventAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>({});
  const [sort, setSort] = useState<SortKey>("date");
  const backwards = !!range.from && !!range.to && range.to < range.from;

  const query = useQuery({
    queryKey: ["analytics", "events", range.from ?? "", range.to ?? ""],
    queryFn: () => getCrossEventAnalytics(range),
    enabled: !backwards,
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const filtered = !!range.from || !!range.to;

  return (
    <div className="workspace-dashboard min-h-dvh overflow-hidden bg-dashboard">
      <PageHeader
        width="wide"
        className="relative z-10"
        title="Cross-event Analytics"
        description="Your events added up, and next to each other."
      />

      <div className={`${HOME_WRAP} relative z-10 space-y-6 pb-10`}>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event dates">
          {PRESETS.map((preset) => {
            const dates = presetRange(preset);
            return (
              <Chip key={preset} selected={sameRange(range, dates)} onClick={() => setRange(dates)}>
                {preset}
              </Chip>
            );
          })}
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <DateField
              value={range.from ?? ""}
              onChange={(from) => setRange((r) => ({ ...r, from }))}
              ariaLabel="Events from"
              placeholder="From"
              wrapperClassName="flex-1 sm:w-36"
              className={FIELD}
            />
            <span className="text-sm text-muted-foreground">to</span>
            <DateField
              value={range.to ?? ""}
              onChange={(to) => setRange((r) => ({ ...r, to }))}
              ariaLabel="Events to"
              placeholder="To"
              wrapperClassName="flex-1 sm:w-36"
              className={FIELD}
            />
          </div>
        </div>

        {backwards ? (
          <p role="alert" className="text-sm text-destructive">
            The end date is before the start date.
          </p>
        ) : isFirstLoad(query) ? (
          <SkeletonRows count={5} />
        ) : loadError(query) || !data ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-sm text-destructive">
              {describeError(query.error, "We couldn’t load your analytics.")}
            </p>
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        ) : data.events.length === 0 ? (
          <NoEvents filtered={filtered} onClear={() => setRange({})} />
        ) : (
          <div className={`space-y-8 transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}>
            <AnalyticsTotals data={data} />
            <section>
              <SectionHeader
                title="Compare events"
                description="Invited, attending and declined count your guest list. Ticket holders are counted as tickets."
                actions={
                  <Select
                    aria-label="Sort events by"
                    wrapperClassName="w-48"
                    align="end"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                  >
                    <option value="date">Latest first</option>
                    {COLUMNS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                }
              />
              <div className="mt-4">
                <EventComparison events={data.events} sort={sort} onSort={setSort} />
              </div>
              {data.totals.ticketsSold > 0 && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Ticket revenue is what buyers paid for tickets, less refunds and lost chargebacks.
                </p>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export function NoEvents({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="rounded-panel bg-muted px-6 py-14 text-center">
      <p className="font-display text-base font-bold">{filtered ? "No events in these dates" : "No events yet"}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {filtered
          ? "Choose other dates, or look at all of them."
          : "Create an event and its views, replies and attendance are counted here."}
      </p>
      <div className="mt-4">
        {filtered ? (
          <Button size="sm" variant="outline" onClick={onClear}>
            Show all dates
          </Button>
        ) : (
          <Button size="sm" href="/create">
            Create event
          </Button>
        )}
      </div>
    </div>
  );
}
