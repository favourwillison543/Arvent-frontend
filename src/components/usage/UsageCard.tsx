"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useOnReturn } from "@/hooks/useOnReturn";
import {
  naira,
  usage,
  type EventUsage,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

import { checkoutPhotos, checkoutSeats } from "./checkout";
import { loadError } from "@/lib/http/queryState";
import { LARGEST_OPTION, MAX_SEATS } from "@/lib/utils/seatOptions";

/** The quick choices left (50, 100); a bigger number can always be typed. */
const seatOptions = (data: EventUsage) => data.capacity.options ?? [];
const canAddSeats = (data: EventUsage) =>
  data.capacity.authorisedCapacity < MAX_SEATS;
const count = (n: number) => n.toLocaleString("en-NG");

export const usageKey = (eventId: string) => ["usage", eventId] as const;

export function useEventUsage(eventId: string) {
  return useQuery({
    queryKey: usageKey(eventId),
    queryFn: () => usage.overview(eventId),
  });
}

/** Checkout didn't open, or the event was already paid for: show what it has now. */
function useCheckoutReset(eventId: string, reset: () => void) {
  const queryClient = useQueryClient();
  useOnReturn(reset);
  return () => {
    reset();
    void queryClient.invalidateQueries({ queryKey: usageKey(eventId) });
  };
}

/**
 * What the event includes and what was bought (spec §14.1): seats and
 * Memories photos, each with the way to add more.
 */
export default function UsageCard({
  eventId,
  readOnly = false,
}: {
  eventId: string;
  readOnly?: boolean;
}) {
  const query = useEventUsage(eventId);
  const [dialog, setDialog] = useState<"seats" | "photos" | null>(null);
  const data = query.data;
  // The buttons are always there (buy any time, not only when full); they
  // only grey out when payments are switched off.
  const canBuy = !readOnly && !!data?.paymentsAvailable;
  const showBuy = !readOnly;

  return (
    <section className="rounded-sheet border border-border bg-surface p-5 sm:p-6">
      <SectionHeader
        align="start"
        eyebrow="Usage"
        title="Guest capacity and photos"
        description={
          data
            ? `Every event includes ${data.capacity.includedSeats} seats, whatever your plan. Raise the total to 50, 100 or any bigger number at ${naira(data.capacity.seatPriceKobo)} a seat, or add a photo pack. Both are paid once, for this event only.`
            : "What this event includes, and how to add more."
        }
      />

      {query.isLoading ? (
        <SkeletonRows count={2} className="mt-4" />
      ) : loadError(query) || !data ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-destructive">
            {describeError(query.error, "We couldn’t load this event’s usage.")}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          <Meter
            label="Guest capacity"
            used={data.capacity.committedSeats}
            total={data.capacity.configured}
            detail={seatDetail(data)}
            action={
              showBuy && canAddSeats(data) ? (
                <Button
                  size="sm"
                  disabled={!canBuy}
                  onClick={() => setDialog("seats")}
                >
                  Add seats
                </Button>
              ) : null
            }
          />
          <Meter
            label="Memories photos"
            used={data.memories.used}
            total={data.memories.allowance}
            detail={
              data.memories.purchasedPhotos > 0
                ? `${data.memories.includedPhotos} included + ${data.memories.purchasedPhotos} bought`
                : `${data.memories.includedPhotos} included`
            }
            action={
              showBuy ? (
                <Button
                  size="sm"
                  disabled={!canBuy}
                  onClick={() => setDialog("photos")}
                >
                  Add photos
                </Button>
              ) : null
            }
          />
          {data.purchases.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">
                Purchases ({data.purchases.length})
              </summary>
              <ul className="mt-2 space-y-1.5">
                {data.purchases.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3 text-xs">
                    <span>
                      {p.type === "additional_capacity"
                        ? `${p.quantity} seats`
                        : `${p.quantity} photos`}{" "}
                      ·{" "}
                      {new Date(p.createdAt).toLocaleDateString("en-NG", {
                        dateStyle: "medium",
                      })}
                    </span>
                    <span className="tabular-nums">
                      {naira(p.totalKobo)} ·{" "}
                      {p.status === "fulfilled"
                        ? "Paid"
                        : p.status === "pending"
                          ? "Awaiting payment"
                          : "Cancelled"}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {!data.paymentsAvailable && !readOnly && (
            <p className="text-xs text-muted-foreground">
              Payments are switched off right now, so seats and photos can’t be
              bought yet.
            </p>
          )}
        </div>
      )}

      {dialog === "seats" && data && (
        <BuySeatsDialog
          eventId={eventId}
          usage={data}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "photos" && data && (
        <BuyPhotosDialog
          eventId={eventId}
          usage={data}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

/**
 * "Add seats" / "Add photos" anywhere on an event (guest list, memories): the
 * same dialog as the overview card, so organisers find it where they need it.
 */
export function BuyMoreButton({
  eventId,
  kind,
  readOnly = false,
  variant = "outline",
}: {
  eventId: string;
  kind: "seats" | "photos";
  readOnly?: boolean;
  variant?: "primary" | "outline";
}) {
  const query = useEventUsage(eventId);
  const [open, setOpen] = useState(false);
  const data = query.data;
  if (readOnly) return null;
  // The event already holds the most there is.
  if (kind === "seats" && data && !canAddSeats(data)) return null;

  return (
    <>
      <Button
        size="sm"
        variant={variant}
        className="shrink-0"
        disabled={!data?.paymentsAvailable}
        onClick={() => setOpen(true)}
      >
        {kind === "seats" ? "Add seats" : "Add photos"}
      </Button>
      {open && data && kind === "seats" && (
        <BuySeatsDialog
          eventId={eventId}
          usage={data}
          onClose={() => setOpen(false)}
        />
      )}
      {open && data && kind === "photos" && (
        <BuyPhotosDialog
          eventId={eventId}
          usage={data}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function seatDetail(data: EventUsage) {
  const c = data.capacity;
  const owned =
    c.purchasedSeats > 0
      ? `${c.includedSeats} included + ${c.purchasedSeats} bought`
      : `${c.includedSeats} included`;
  return `${owned} · ${c.remaining} available`;
}

function Meter({
  label,
  used,
  total,
  detail,
  action,
}: {
  label: string;
  used: number;
  total: number | null;
  detail: string;
  action: React.ReactNode;
}) {
  const percent = total ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-sm tabular-nums text-muted-foreground">
          {used}
          {total !== null ? ` / ${total}` : ""}
        </span>
      </div>
      {total !== null && (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-foreground transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{detail}</p>
        {action}
      </div>
    </div>
  );
}

/**
 * Guest capacity for this one event: a total of 50, 100 or a bigger number the
 * organiser types, at the API's price per seat. The API prices the checkout.
 * Nothing changes until the payment is confirmed.
 */
export function BuySeatsDialog({
  eventId,
  usage: data,
  onClose,
  needed = 0,
  reason,
  onPay,
}: {
  eventId: string;
  usage: EventUsage;
  onClose: () => void;
  /** The total that must fit, when something needs a known number of seats. */
  needed?: number;
  /** Why the organiser was sent here. */
  reason?: string;
  /** Runs just before leaving for Paystack. */
  onPay?: () => void;
}) {
  const c = data.capacity;
  const options = seatOptions(data).filter((o) => o.capacity >= needed);
  const least = Math.max(LARGEST_OPTION, c.authorisedCapacity, needed - 1) + 1;
  const [target, setTarget] = useState<number | "own">(
    options[0]?.capacity ?? "own",
  );
  const [own, setOwn] = useState(needed > LARGEST_OPTION ? String(needed) : "");
  const [busy, setBusy] = useState(false);
  const stopped = useCheckoutReset(eventId, () => setBusy(false));
  const typed = Number(own);
  const ownFits =
    Number.isInteger(typed) && typed >= least && typed <= MAX_SEATS;
  const ownSeats = typed - c.authorisedCapacity;
  const chosen =
    target !== "own"
      ? options.find((o) => o.capacity === target)
      : ownFits
        ? {
            capacity: typed,
            additionalSeats: ownSeats,
            totalKobo: ownSeats * c.seatPriceKobo,
          }
        : undefined;

  const pay = async () => {
    if (!chosen) return;
    setBusy(true);
    onPay?.();
    if (!(await checkoutSeats(eventId, chosen.capacity))) stopped();
  };

  return (
    <Modal title="Guest capacity" onClose={onClose}>
      {reason && <p className="mb-3 text-sm font-semibold">{reason}</p>}
      <p className="text-sm text-muted-foreground">
        Pay once for this event only. It isn’t part of a plan, and the seats are
        added when your payment is confirmed.
      </p>

      <fieldset className="mt-4 grid min-w-0 gap-2.5 sm:grid-cols-2">
        <legend className="sr-only">New total capacity</legend>
        {options.map((o) => (
          <label
            key={o.capacity}
            className="flex cursor-pointer flex-col gap-1 rounded-panel border border-border bg-dashboard p-4 transition hover:border-muted-foreground has-[:checked]:border-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              name="seat-option"
              value={o.capacity}
              checked={target === o.capacity}
              onChange={() => setTarget(o.capacity)}
              className="sr-only"
            />
            <span className="font-display text-lg font-bold">
              {o.capacity} people
            </span>
            <span className="text-sm text-muted-foreground">
              +{o.additionalSeats} seats · {naira(o.totalKobo)}
            </span>
          </label>
        ))}
        <label className="flex cursor-pointer flex-col gap-1 rounded-panel border border-border bg-dashboard p-4 transition hover:border-muted-foreground has-[:checked]:border-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 sm:col-span-2">
          <input
            type="radio"
            name="seat-option"
            value="own"
            checked={target === "own"}
            onChange={() => setTarget("own")}
            className="sr-only"
          />
          <span className="font-display text-lg font-bold">
            Enter your own number
          </span>
          <span className="text-sm text-muted-foreground">
            {count(least)} people or more · {naira(c.seatPriceKobo)} a seat
          </span>
        </label>
      </fieldset>
      {target === "own" && (
        <div className="mt-2.5">
          <Input
            aria-label="Total number of people"
            aria-invalid={own !== "" && !ownFits}
            type="number"
            inputMode="numeric"
            min={least}
            max={MAX_SEATS}
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            placeholder="Total people, for example 300"
          />
          {own !== "" && !ownFits && (
            <p role="alert" className="mt-1.5 text-xs text-destructive">
              Enter a whole number from {count(least)} to {count(MAX_SEATS)}.
            </p>
          )}
        </div>
      )}

      <dl className="mt-4 space-y-1.5 rounded-field border border-border bg-dashboard p-4 text-sm">
        <Row label="Current capacity" value={String(c.configured)} />
        <Row label="Occupied seats" value={String(c.committedSeats)} />
        <Row label="Available seats" value={String(c.remaining)} />
        {chosen && (
          <>
            <Row label="Seats being added" value={`+${count(chosen.additionalSeats)}`} />
            <Row label="Amount to pay" value={naira(chosen.totalKobo)} strong />
          </>
        )}
      </dl>

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy || !chosen} onClick={() => void pay()}>
          {busy
            ? "Opening secure checkout…"
            : chosen
              ? `Pay ${naira(chosen.totalKobo)}`
              : "Choose a capacity"}
        </Button>
      </div>
    </Modal>
  );
}

/** The two Memories packs; slots add to this event's allowance. */
export function BuyPhotosDialog({
  eventId,
  usage: data,
  onClose,
}: {
  eventId: string;
  usage: EventUsage;
  onClose: () => void;
}) {
  const [pack, setPack] = useState(data.memories.packs[0]?.code ?? "");
  const [busy, setBusy] = useState(false);
  const stopped = useCheckoutReset(eventId, () => setBusy(false));
  const chosen = data.memories.packs.find((p) => p.code === pack);

  const pay = async () => {
    setBusy(true);
    if (!(await checkoutPhotos(eventId, pack))) stopped();
  };

  return (
    <Modal title="Add Memories photos" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        {data.memories.used} of {data.memories.allowance} photos used. A pack
        adds photos to this event’s album once payment is confirmed.
      </p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {data.memories.packs.map((p) => (
          <label
            key={p.code}
            className="flex cursor-pointer flex-col gap-1 rounded-panel border border-border bg-dashboard p-4 transition hover:border-muted-foreground has-[:checked]:border-foreground"
          >
            <input
              type="radio"
              name="memories-pack"
              value={p.code}
              checked={pack === p.code}
              onChange={() => setPack(p.code)}
              className="sr-only"
            />
            <span className="font-display text-lg font-bold">
              +{p.photos} photos
            </span>
            <span className="text-sm text-muted-foreground">
              {naira(p.priceKobo)}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy || !chosen} onClick={() => void pay()}>
          {busy
            ? "Opening secure checkout…"
            : chosen
              ? `Pay ${naira(chosen.priceKobo)}`
              : "Choose a pack"}
        </Button>
      </div>
    </Modal>
  );
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
