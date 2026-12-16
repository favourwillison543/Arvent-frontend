"use client";

import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RefreshCw, TriangleAlert } from "lucide-react";

import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Collapsible } from "@/components/ui/Collapsible";
import DateField from "@/components/ui/DateField";
import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { naira } from "@/lib/api/billing";
import { admin, type Finance, type FinancePeriod } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";

import { barLabel, change, rangeText } from "./finance";
import MoneyChart from "./MoneyChart";
import { loadError } from "@/lib/http/queryState";

const PERIODS: [FinancePeriod, string][] = [
  ["today", "Today"],
  ["week", "This week"],
  ["month", "This month"],
  ["quarter", "This quarter"],
  ["year", "This year"],
  ["all", "All time"],
  ["custom", "Choose dates"],
];

const SOURCE: Record<Finance["sources"][number]["source"], string> = {
  tickets: "Tickets",
  seats: "Extra seats",
  photos: "Photo packs",
  plans: "Plus and Pro plans",
};

/** Money through Paystack and what Arvent earned from it, for any period. */
export function FinanceReport() {
  const [period, setPeriod] = useState<FinancePeriod>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const ready = period !== "custom" || (!!from && !!to);
  const wrongWay = period === "custom" && !!from && !!to && to < from;

  const report = useQuery({
    queryKey: ["admin", "finance", period, ...(period === "custom" ? [from, to] : [])],
    queryFn: () => admin.finance(period === "custom" ? { period, from, to } : { period }),
    enabled: ready && !wrongWay,
    placeholderData: keepPreviousData,
  });
  const data = report.data;

  return (
    <div className="space-y-8">
      <section aria-label="Period">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map(([id, text]) => (
            <Chip key={id} selected={period === id} onClick={() => setPeriod(id)}>
              {text}
            </Chip>
          ))}
        </div>
        {period === "custom" && (
          <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
            <DateBox label="From" value={from} onChange={setFrom} />
            <DateBox label="To" value={to} onChange={setTo} />
          </div>
        )}
        {wrongWay ? (
          <p role="alert" className="mt-3 text-sm text-destructive-ink">
            The end date is before the start date.
          </p>
        ) : !ready ? (
          <p className="mt-3 text-sm text-muted-foreground">Choose both dates to see the report.</p>
        ) : null}
      </section>

      {!ready || wrongWay ? null : loadError(report) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-border bg-surface p-4">
          <p role="alert" className="text-sm text-destructive-ink">
            {describeError(report.error, "We couldn’t load the revenue report.")}
          </p>
          <Button size="sm" variant="outline" onClick={() => void report.refetch()}>
            Try again
          </Button>
        </div>
      ) : !data ? (
        <SkeletonRows count={4} />
      ) : (
        <div
          aria-busy={report.isFetching}
          className={`space-y-8 transition-opacity ${report.isPlaceholderData ? "opacity-50" : ""}`}
        >
          <Report data={data} refreshing={report.isFetching} onRefresh={() => void report.refetch()} />
        </div>
      )}
    </div>
  );
}

function DateBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{label}</p>
      <DateField
        value={value}
        onChange={onChange}
        ariaLabel={label}
        placeholder="Choose a date"
        wrapperClassName="rounded-field border border-border bg-surface px-3"
      />
    </div>
  );
}

function Report({
  data,
  refreshing,
  onRefresh,
}: {
  data: Finance;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { totals, previous, comparedWith } = data;
  const before = comparedWith ? rangeText(comparedWith) : "";
  const delta = (now: number, then: number | undefined) =>
    previous && then !== undefined ? <Change now={now} then={then} before={before} /> : null;

  return (
    <>
      <Notes data={data} />

      <section>
        <SectionHeader
          title={rangeText(data)}
          description={`${totals.payments.toLocaleString("en-NG")} confirmed ${totals.payments === 1 ? "payment" : "payments"}, in Lagos time.`}
          actions={
            <Button size="sm" variant="outline" disabled={refreshing} onClick={onRefresh}>
              <RefreshCw aria-hidden className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          }
        />
        <dl className="mt-4 grid gap-4 md:grid-cols-2">
          <Headline
            label="Total through Paystack"
            value={totals.processedKobo}
            note="Everything customers paid on Arvent."
          >
            {delta(totals.processedKobo, previous?.processedKobo)}
          </Headline>
          <Headline
            label="Arvent’s revenue"
            value={totals.revenueKobo}
            note="Arvent’s part of those payments, before Paystack’s fees."
          >
            {delta(totals.revenueKobo, previous?.revenueKobo)}
          </Headline>
        </dl>

        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <Figure
            label="Paid to organisers"
            value={naira(totals.organizersKobo)}
            note="Ticket money Paystack sends to their banks."
          />
          <Figure
            label="Paystack’s fees"
            value={naira(totals.paystackFeesKobo)}
            note={
              totals.feesMissing
                ? `Paystack hasn’t reported the fee for ${totals.feesMissing} of these payments.`
                : "What Paystack kept for processing."
            }
          />
          <Figure
            label="Revenue after fees"
            value={naira(totals.netRevenueKobo)}
            note="Arvent’s revenue less Paystack’s fees."
          />
        </dl>
      </section>

      <section aria-label="Over time">
        <div className="grid gap-4 lg:grid-cols-2">
          <MoneyChart
            title="Through Paystack"
            series={data.series}
            bucket={data.bucket}
            value={(bar) => bar.processedKobo}
          />
          <MoneyChart
            title="Arvent’s revenue"
            series={data.series}
            bucket={data.bucket}
            value={(bar) => bar.revenueKobo}
          />
        </div>
        <div className="mt-4">
          <Collapsible title="These figures as a table">
            <Table
              framed={false}
              head={["When", "Payments", "Through Paystack", "Arvent’s revenue"]}
              rows={data.series
                .filter((bar) => bar.payments > 0)
                .map((bar) => [
                  barLabel(bar.at, data.bucket, true),
                  bar.payments.toLocaleString("en-NG"),
                  naira(bar.processedKobo),
                  naira(bar.revenueKobo),
                ])}
            />
          </Collapsible>
        </div>
      </section>

      <section>
        <SectionHeader title="Where it came from" />
        <div className="mt-4">
          <Table
            head={["Source", "Payments", "Through Paystack", "To organisers", "Arvent’s revenue"]}
            rows={data.sources.map((s) => [
              SOURCE[s.source],
              s.payments.toLocaleString("en-NG"),
              naira(s.processedKobo),
              naira(s.organizersKobo),
              naira(s.revenueKobo),
            ])}
          />
        </div>
      </section>

      <section>
        <SectionHeader
          title="Money given back"
          description="Counted on the day it went back, and not taken off the figures above."
        />
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <Figure
            label="Refunds"
            value={naira(totals.refunds.amountKobo)}
            note={`${totals.refunds.count} completed`}
          />
          <Figure
            label="Chargebacks lost"
            value={naira(totals.chargebacks.amountKobo)}
            note={`${totals.chargebacks.count} lost`}
          />
          <Figure
            label="Paid twice"
            value={naira(totals.duplicates.amountKobo)}
            note={`${totals.duplicates.payments} ${totals.duplicates.payments === 1 ? "payment" : "payments"} received in this period. Owed back, so never counted as revenue.`}
          />
        </dl>
      </section>
    </>
  );
}

/** What could make these figures mean less than they seem to. */
function Notes({ data }: { data: Finance }) {
  const notes = [
    data.mode !== "live" && "These are test payments. No real money has moved.",
    data.unclassifiedPayments > 0 &&
      `${data.unclassifiedPayments} older ${data.unclassifiedPayments === 1 ? "payment is" : "payments are"} still being sorted into test or live and not counted yet. This finishes on its own within a few hours.`,
  ].filter((note): note is string => !!note);
  if (!notes.length) return null;

  return (
    <ul role="status" className="space-y-2 rounded-panel border border-border bg-surface p-4 text-sm">
      {notes.map((note) => (
        <li key={note} className="flex items-start gap-2">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-status-maybe" />
          {note}
        </li>
      ))}
    </ul>
  );
}

function Headline({
  label,
  value,
  note,
  children,
}: {
  label: string;
  value: number;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-panel border border-border bg-surface p-4 sm:p-6">
      <dt className="text-sm font-semibold">{label}</dt>
      <dd className="mt-2 break-words font-display text-3xl font-bold sm:text-4xl">{naira(value)}</dd>
      <dd className="mt-2 text-sm text-muted-foreground">{note}</dd>
      {children}
    </div>
  );
}

/** In words, not colour alone: more or less, than what, and when that was. */
function Change({ now, then, before }: { now: number; then: number; before: string }) {
  const percent = change(now, then);
  return (
    <dd className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
      {percent === null ? (
        `Nothing to compare with: no money came in ${before}.`
      ) : (
        <>
          <span className="font-semibold text-foreground">
            {percent === 0 ? "About the same" : `${percent > 0 ? "Up" : "Down"} ${Math.abs(percent)}%`}
          </span>{" "}
          from {naira(then)} ({before})
        </>
      )}
    </dd>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="min-w-0 rounded-panel border border-border bg-surface p-4">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-display text-2xl font-bold">{value}</dd>
      <dd className="mt-1 text-xs text-muted-foreground">{note}</dd>
    </div>
  );
}

/** Columns from a tablet up; on a phone each row becomes a short list, so no figure sits off-screen. */
function Table({ head, rows, framed = true }: { head: string[]; rows: string[][]; framed?: boolean }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No payments in this period.</p>;
  return (
    <div className={`${framed ? "rounded-panel border border-border bg-surface" : "-mx-4 -my-4"}`}>
      <ul className="divide-y divide-border text-sm sm:hidden">
        {rows.map(([first, ...rest]) => (
          <li key={first} className="px-4 py-3">
            <p className="font-semibold">{first}</p>
            <dl className="mt-1 space-y-1">
              {rest.map((cell, i) => (
                <div key={head[i + 1]} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{head[i + 1]}</dt>
                  <dd className="tabular-nums">{cell}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <table className="hidden w-full text-sm sm:table">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            {head.map((title, i) => (
              <th key={title} scope="col" className={`px-4 py-3 font-semibold ${i ? "text-right" : "text-left"}`}>
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([first, ...rest]) => (
            <tr key={first}>
              <th scope="row" className="px-4 py-3 text-left font-semibold">
                {first}
              </th>
              {rest.map((cell, i) => (
                <td key={head[i + 1]} className="px-4 py-3 text-right tabular-nums">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
