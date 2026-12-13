"use client";

import type { ArrivalStatus, Guest } from "@/lib/types/guest";
import Button from "@/components/ui/Button";

const OPTIONS: { value: ArrivalStatus; label: string }[] = [
  { value: "on_the_way", label: "I’m on my way" },
  { value: "running_late", label: "I’m running late" },
];

/**
 * "I'm on my way" / "I'm running late" for a confirmed guest. It tells the host
 * what to expect; it never checks anyone in — the door still does that.
 */
export function ArrivalUpdate({
  guest,
  busy,
  onChange,
}: {
  guest: Guest;
  busy: boolean;
  onChange: (status: ArrivalStatus | null) => Promise<unknown>;
}) {
  if (guest.rsvpStatus !== "going" || guest.checkedInAt) return null;

  return (
    <div className="mt-3 border-t border-[color:var(--line)] pt-3">
      <ArrivalButtons
        current={guest.arrival?.status ?? null}
        busy={busy}
        onChange={onChange}
      />
    </div>
  );
}

/** The question and its two answers, for a guest or for one ticket. */
export function ArrivalButtons({
  current,
  busy,
  onChange,
}: {
  current: ArrivalStatus | null;
  busy: boolean;
  onChange: (status: ArrivalStatus | null) => Promise<unknown>;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">Heading over?</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Let the host know. This doesn’t check you in.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={current === option.value ? "primary" : "outline"}
            aria-pressed={current === option.value}
            disabled={busy}
            onClick={() =>
              void onChange(current === option.value ? null : option.value)
            }
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
