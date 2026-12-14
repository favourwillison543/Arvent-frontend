"use client";

import { useState, type KeyboardEvent } from "react";

import { CARD_TITLE } from "@/components/ui/type";
import { naira } from "@/lib/api/billing";
import type { Finance } from "@/lib/api/admin";

import { axisTop, barLabel, labelled, shortNaira } from "./finance";

type Bar = Finance["series"][number];

/**
 * One amount over time, as columns from zero. Point at, tap or arrow through
 * the columns to read one; every figure is also in the table under the charts.
 */
export default function MoneyChart({
  title,
  series,
  bucket,
  value,
}: {
  title: string;
  series: Bar[];
  bucket: Finance["bucket"];
  value: (bar: Bar) => number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const top = axisTop(Math.max(0, ...series.map(value)));
  const labels = labelled(series.length, 4);
  const shown = active === null ? undefined : series[active];

  const onKeyDown = (event: KeyboardEvent) => {
    const last = series.length - 1;
    const to = {
      ArrowLeft: Math.max(0, (active ?? series.length) - 1),
      ArrowRight: Math.min(last, (active ?? -1) + 1),
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === "Escape") setActive(null);
    if (to === undefined) return;
    event.preventDefault();
    setActive(to);
  };

  return (
    <figure className="min-w-0 rounded-panel border border-border bg-surface p-4 sm:p-6">
      <figcaption className="flex min-h-12 flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <span className={CARD_TITLE}>{title}</span>
        {/* One fixed place for the reading, so nothing covers the columns or runs off a phone. */}
        <span aria-live="polite" className="text-right text-xs text-muted-foreground">
          {shown && (
            <>
              <span className="block text-sm font-semibold tabular-nums text-foreground">
                {naira(value(shown))}
              </span>
              {barLabel(shown.at, bucket, true)}
            </>
          )}
        </span>
      </figcaption>

      {top === 0 ? (
        <p className="grid h-48 place-items-center text-sm text-muted-foreground">
          No money in this period.
        </p>
      ) : (
        <div className="mt-4 flex gap-2">
          <div
            aria-hidden
            className="flex h-48 shrink-0 flex-col justify-between text-right text-2xs tabular-nums text-muted-foreground"
          >
            {[top, top / 2, 0].map((tick) => (
              <span key={tick} className="-my-2">
                {shortNaira(tick)}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div
              role="group"
              tabIndex={0}
              aria-label={`${title}. ${series.length} columns; use the arrow keys to read each one.`}
              onKeyDown={onKeyDown}
              onBlur={() => setActive(null)}
              onPointerLeave={() => setActive(null)}
              className="relative flex h-48 items-end border-b border-border focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-border" />
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-border" />
              {series.map((bar, i) => (
                <div
                  key={bar.at}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                  className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px"
                >
                  {value(bar) > 0 && (
                    <div
                      style={{ height: `${(value(bar) / top) * 100}%` }}
                      className={`min-h-0.5 w-full max-w-6 rounded-t-sm bg-foreground transition-opacity ${
                        active !== null && active !== i ? "opacity-35" : ""
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
            <div aria-hidden className="mt-2 flex h-5 text-2xs text-muted-foreground">
              {series.map((bar, i) => (
                <span key={bar.at} className="relative min-w-0 flex-1">
                  {labels.has(i) && (
                    <span
                      className={`absolute whitespace-nowrap ${
                        series.length === 1
                          ? "left-1/2 -translate-x-1/2"
                          : i === 0
                            ? "left-0"
                            : i === series.length - 1
                              ? "right-0"
                              : "left-1/2 -translate-x-1/2"
                      }`}
                    >
                      {barLabel(bar.at, bucket)}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
