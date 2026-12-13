import type { ReactNode } from "react";

/**
 * "3 of 5 used" with a thin bar. The numbers are always written out, so the
 * state never depends on the bar's colour alone.
 */
export default function UsageMeter({
  label,
  used,
  limit,
  unit,
  note,
}: {
  label: string;
  used: number;
  limit: number;
  /** "events", "photos" … */
  unit: string;
  note?: ReactNode;
}) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = limit > 0 && used >= limit;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          <span className="font-semibold text-foreground">{used}</span> of {limit} {unit} used
        </p>
      </div>
      <div
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={`${used} of ${limit} ${unit} used`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${full ? "bg-foreground" : "bg-brand"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}
