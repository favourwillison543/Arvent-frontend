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
  type CapacityQuote,
  type EventUsage,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

import { checkoutPhotos, checkoutSeats } from "./checkout";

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
        title="Seats and photos"
        description={
          data
            ? `${data.capacity.includedSeats} seats and ${data.memories.includedPhotos} Memories photos are included with this event. Add more whenever you like: ${naira(data.capacity.seatPriceKobo)} a seat, or a photo pack for this event only.`
            : "What this event includes, and how to add more."
        }
      />

      {query.isLoading ? (
        <SkeletonRows count={2} className="mt-4" />
      ) : query.error || !data ? (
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
            label="Seats"
            used={data.capacity.committedSeats}
            total={data.capacity.configured}
            detail={seatDetail(data)}
            action={
              showBuy ? (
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
  return c.purchasedSeats > 0
    ? `${c.includedSeats} included + ${c.purchasedSeats} bought`
    : `${c.includedSeats} included`;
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

/** Pick the new total; the API prices only the seats the event doesn't have yet. */
export function BuySeatsDialog({
  eventId,
  usage: data,
  onClose,
  suggested,
  reason,
  onPay,
}: {
  eventId: string;
  usage: EventUsage;
  onClose: () => void;
  /** The total to start from, when something needs a known number of seats. */
  suggested?: number;
  /** Why the organiser was sent here. */
  reason?: string;
  /** Runs just before leaving for Paystack. */
  onPay?: () => void;
}) {
  const current = data.capacity.authorisedCapacity;
  const [target, setTarget] = useState(String(suggested ?? current + 10));
  const [quote, setQuote] = useState<CapacityQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stopped = useCheckoutReset(eventId, () => {
    setBusy(false);
    setQuote(null);
  });
  const wanted = Number(target);
  const valid =
    Number.isInteger(wanted) && wanted > current && wanted <= 100_000;

  const price = async () => {
    setBusy(true);
    setError("");
    try {
      setQuote((await usage.quote(eventId, wanted)).quote);
    } catch (cause) {
      setError(describeError(cause, "We couldn’t price those seats."));
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    setBusy(true);
    onPay?.();
    if (!(await checkoutSeats(eventId, wanted))) stopped();
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      {reason && <p className="mb-3 text-sm font-semibold">{reason}</p>}
      <p className="text-sm text-muted-foreground">
        This event can hold {current} people. Extra seats are{" "}
        {naira(data.capacity.seatPriceKobo)} each and are added once payment is
        confirmed.
      </p>
      <div className="mt-4">
        <Input
          label="New total seats"
          type="number"
          inputMode="numeric"
          min={current + 1}
          value={target}
          onChange={(e) => {
            setTarget(e.target.value);
            setQuote(null);
          }}
        />
      </div>

      {quote && (
        <dl className="mt-4 space-y-1.5 rounded-field border border-border bg-dashboard p-4 text-sm">
          <Row
            label="Seats you have"
            value={String(quote.authorisedCapacity)}
          />
          <Row label="Extra seats" value={String(quote.additionalSeats)} />
          <Row label="Total" value={naira(quote.totalKobo)} strong />
        </dl>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        {quote && quote.requestedCapacity === wanted ? (
          <Button
            disabled={busy || quote.additionalSeats === 0}
            onClick={() => void pay()}
          >
            {busy ? "Opening secure checkout…" : `Pay ${naira(quote.totalKobo)}`}
          </Button>
        ) : (
          <Button disabled={busy || !valid} onClick={() => void price()}>
            {busy ? "Checking…" : "See price"}
          </Button>
        )}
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
