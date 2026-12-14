import type { Finance } from "@/lib/api/admin";

/*
 * Dates and sums for the Revenue page. The API's days are Lagos days, so they
 * are read in Lagos time whatever clock the admin's computer keeps.
 */

const LAGOS = "Africa/Lagos";

const part = (options: Intl.DateTimeFormatOptions, timeZone = LAGOS) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone });

const DAY = part({ day: "numeric", month: "short" });
const DAY_YEAR = part({ day: "numeric", month: "short", year: "numeric" });

/** "1 – 13 Dec 2026" style range. `to` is exclusive, as the API sends it. */
export function rangeText(range: { from: string | null; to: string }): string {
  const last = new Date(new Date(range.to).getTime() - 1);
  if (!range.from) return `Up to ${DAY_YEAR.format(last)}`;
  const first = new Date(range.from);
  const to = DAY_YEAR.format(last);
  if (DAY_YEAR.format(first) === to) return to;
  return first.getFullYear() === last.getFullYear()
    ? `${DAY.format(first)} – ${to}`
    : `${DAY_YEAR.format(first)} – ${to}`;
}

/** The API writes bars as Lagos wall-clock hours ("2026-12-13T14"): read them as they stand. */
const wall = (at: string) => new Date(`${at}:00:00Z`);

export function barLabel(at: string, bucket: Finance["bucket"], full = false): string {
  const date = wall(at);
  if (bucket === "hour") {
    return part({ hour: "2-digit", minute: "2-digit" }, "UTC").format(date);
  }
  if (bucket === "month") {
    return part({ month: full ? "long" : "short", year: "numeric" }, "UTC").format(date);
  }
  const day = part(
    full ? { weekday: "short", day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" },
    "UTC",
  ).format(date);
  return full && bucket === "week" ? `Week of ${day.replace(/^\w+,? /, "")}` : day;
}

/** "₦1.2M" for an axis. Exact amounts are in the tooltip and the table. */
export function shortNaira(kobo: number): string {
  return `₦${new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(kobo / 100)}`;
}

/** A round top for the axis: 1, 1.5, 2, 2.5, 3 or 5 times a power of ten, at or above the tallest bar. */
export function axisTop(max: number): number {
  if (max <= 0) return 0;
  const power = 10 ** Math.floor(Math.log10(max));
  return (([1, 1.5, 2, 2.5, 3, 5, 10].find((step) => step * power >= max) ?? 10) * power);
}

/** How far from the earlier figure, in whole percent. `null` when there was nothing to compare with. */
export function change(now: number, before: number): number | null {
  return before > 0 ? Math.round(((now - before) / before) * 100) : null;
}

/** Which bars get a label under them: the first, the last, and evenly between. */
export function labelled(count: number, most: number): Set<number> {
  if (count <= most) return new Set(Array.from({ length: count }, (_, i) => i));
  const step = (count - 1) / (most - 1);
  return new Set(Array.from({ length: most }, (_, i) => Math.round(i * step)));
}
