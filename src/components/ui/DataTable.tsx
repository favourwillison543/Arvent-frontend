"use client";

import { useState, type ReactNode } from "react";
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";

import { SkeletonRows } from "./Skeleton";
import { describeError } from "@/lib/http/errorMessage";

export type Column<T> = {
  header: string;
  /** Nothing to show: return null, and a phone leaves the line out. */
  cell: (row: T) => ReactNode;
  /** Figures line up on the right. */
  numeric?: boolean;
  /** Long text that may wrap. Everything else stays on one line. */
  wrap?: boolean;
};

/**
 * Rows and columns where there is room; in a narrow space each row becomes a
 * short labelled list, so nothing has to be scrolled sideways on a phone.
 * The first column names the row.
 */
export function DataTable<T extends { id: string }>({
  label,
  columns,
  rows,
  actions,
}: {
  label: string;
  columns: Column<T>[];
  rows: T[];
  actions?: (row: T) => ReactNode;
}) {
  const [first, ...rest] = columns;
  return (
    <div className="@container rounded-panel border border-border bg-surface text-sm">
      <ul aria-label={label} className="divide-y divide-border @2xl:hidden">
        {rows.map((row) => {
          const buttons = actions?.(row);
          return (
            <li key={row.id} className="px-4 py-4">
              <div className="break-words font-semibold">{first.cell(row)}</div>
              <dl className="mt-2 space-y-1">
                {rest.map((column) => {
                  const value = column.cell(row);
                  return value == null || value === "" ? null : (
                    <div key={column.header} className="flex justify-between gap-4">
                      <dt className="shrink-0 text-muted-foreground">{column.header}</dt>
                      <dd className="min-w-0 break-words text-right tabular-nums">{value}</dd>
                    </div>
                  );
                })}
              </dl>
              {buttons && <div className="mt-3 flex flex-wrap gap-2">{buttons}</div>}
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-x-auto @2xl:block">
        <table aria-label={label} className="w-full">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 font-semibold ${column.numeric ? "text-right" : "text-left"}`}
                >
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id} className="align-middle hover:bg-muted/40">
                {columns.map((column, i) => {
                  const skin = `px-4 py-3 ${column.numeric ? "text-right tabular-nums" : "text-left"} ${
                    column.wrap ? "min-w-40 max-w-72 break-words" : "whitespace-nowrap"
                  }`;
                  return i === 0 ? (
                    <th key={column.header} scope="row" className={`${skin} font-semibold`}>
                      {column.cell(row)}
                    </th>
                  ) : (
                    <td key={column.header} className={skin}>
                      {column.cell(row)}
                    </td>
                  );
                })}
                {actions && (
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap justify-end gap-2">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A second, quieter line inside a cell. */
export function Sub({ children }: { children: ReactNode }) {
  return <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{children}</span>;
}

/** The same buttons as under the guest list. */
const PAGE_BUTTON =
  "rounded-full bg-muted px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-border disabled:pointer-events-none disabled:opacity-30";

/** Previous / next under any list. Hidden while everything fits on one page. */
export function Pager({
  label,
  position,
  onPrevious,
  onNext,
  busy = false,
}: {
  /** What is being paged, for screen readers: "Activity". */
  label: string;
  /** "1–8 of 43", or "Page 2" when the total isn't known. */
  position: string;
  /** Left out on the first page. */
  onPrevious?: () => void;
  /** Left out on the last page. */
  onNext?: () => void;
  busy?: boolean;
}) {
  if (!onPrevious && !onNext) return null;
  return (
    <nav aria-label={`${label} pages`} className="mt-4 flex items-center justify-between gap-3">
      <p aria-live="polite" className="text-sm tabular-nums text-muted-foreground">
        {position}
      </p>
      <div className="flex gap-2">
        <button type="button" className={PAGE_BUTTON} disabled={!onPrevious || busy} onClick={onPrevious}>
          ‹ Prev
        </button>
        <button type="button" className={PAGE_BUTTON} disabled={!onNext || busy} onClick={onNext}>
          {busy ? "Loading…" : "Next ›"}
        </button>
      </div>
    </nav>
  );
}

/** One page of a list that is already here in full. A list that shrinks falls back to its last page. */
export function pageOf<T>(items: T[], page: number, size: number) {
  const last = Math.max(0, Math.ceil(items.length / size) - 1);
  const current = Math.min(Math.max(0, page), last);
  const rows = items.slice(current * size, (current + 1) * size);
  return {
    rows,
    current,
    hasPrevious: current > 0,
    hasNext: current < last,
    position: `${current * size + 1}–${current * size + rows.length} of ${items.length}`,
  };
}

/** Pages through a list that is already here in full. */
export function usePages<T>(label: string, items: T[], size: number) {
  const [page, setPage] = useState(0);
  const { rows, current, hasPrevious, hasNext, position } = pageOf(items, page, size);
  return {
    rows,
    pager: (
      <Pager
        label={label}
        position={position}
        onPrevious={hasPrevious ? () => setPage(current - 1) : undefined}
        onNext={hasNext ? () => setPage(current + 1) : undefined}
      />
    ),
  };
}

type Pages<T> = InfiniteData<{ items: T[]; nextCursor: string | null }, unknown>;

/** A list the API sends a page at a time: loading, error, empty, the rows and the pages. */
export function QueryTable<T extends { id: string }>({
  label,
  list,
  columns,
  actions,
  empty = "Nothing here.",
}: {
  label: string;
  list: UseInfiniteQueryResult<Pages<T>>;
  columns: Column<T>[];
  actions?: (row: T) => ReactNode;
  empty?: string;
}) {
  const [page, setPage] = useState(0);
  const pages = list.data?.pages ?? [];
  // A new search starts again with one page, so a page further on falls back to it.
  const current = Math.max(0, Math.min(page, pages.length - 1));
  const loaded = current < pages.length - 1;

  const next = async () => {
    if (!loaded) {
      const result = await list.fetchNextPage();
      if ((result.data?.pages.length ?? 0) <= current + 1) return;
    }
    setPage(current + 1);
  };

  if (list.isLoading) return <SkeletonRows count={4} />;
  if (list.error && !pages.length)
    return (
      <p role="alert" className="text-sm text-destructive">
        {describeError(list.error, "We couldn’t load this list.")}
      </p>
    );
  const rows = pages[current]?.items ?? [];
  if (!rows.length && current === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;

  return (
    <>
      <DataTable label={label} columns={columns} rows={rows} actions={actions} />
      {list.error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {describeError(list.error, "We couldn’t load the next page.")}
        </p>
      )}
      <Pager
        label={label}
        position={`Page ${current + 1}`}
        busy={list.isFetchingNextPage}
        onPrevious={current > 0 ? () => setPage(current - 1) : undefined}
        onNext={loaded || list.hasNextPage ? () => void next() : undefined}
      />
    </>
  );
}
