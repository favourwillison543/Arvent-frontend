"use client";

import Button from "@/components/ui/Button";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { naira } from "@/lib/api/billing";
import { RsvpBar } from "@/components/invitation/RsvpBlock";
import { UNAVAILABLE, when, usePublicTypes } from "./publicTypes";

/** The way in for someone who already bought: ticket reference, then an emailed code. */
function TicketAccessLink({ onAccess }: { onAccess: () => void }) {
  return (
    <p className="ev-muted text-center text-xs">
      Have a ticket?{" "}
      <button type="button" onClick={onAccess} className="font-semibold underline underline-offset-2">
        Access as a guest
      </button>
    </p>
  );
}

/**
 * The invitation's answer box for a paid event: what is on sale and the way
 * to buy. No account is needed; Paystack takes the payment.
 */
export function TicketPanel({
  slug,
  onBuy,
  onRecover,
  onAccess,
}: {
  slug: string;
  onBuy: () => void;
  onRecover: () => void;
  /** Left out once this device is already in as a guest. */
  onAccess?: () => void;
}) {
  const query = usePublicTypes(slug);
  const all = query.data?.ticketTypes ?? [];
  // Only what can be bought now, or has sold out (§7.4). Upcoming sales are a note.
  const types = all.filter(
    (t) => t.saleState === "on_sale" || t.saleState === "sold_out",
  );
  const onSale = types.some((t) => t.saleState === "on_sale");
  const nextStart = all
    .filter((t) => t.saleState === "not_started" && t.salesStartAt)
    .map((t) => t.salesStartAt!)
    .sort()[0];

  return (
    <div>
      <p className="ev-rsvp-label">Tickets</p>
      {query.isLoading ? (
        <SkeletonRows count={2} className="mt-3" />
      ) : types.length === 0 ? (
        <p className="ev-muted mt-2 text-sm">
          {nextStart
            ? `Tickets go on sale ${when(nextStart)}.`
            : "Tickets aren’t on sale right now."}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {types.map((t) => (
            <li key={t.id} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold">{t.name}</span>
                <span className="shrink-0 tabular-nums">
                  {UNAVAILABLE[t.saleState] ?? naira(t.priceKobo)}
                </span>
              </div>
              {t.description && (
                <p className="ev-muted mt-0.5 text-xs">{t.description}</p>
              )}
              {t.saleState === "on_sale" && t.salesEndAt && (
                <p className="ev-muted mt-0.5 text-xs">
                  Sales end {when(t.salesEndAt)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <Button className="mt-4" fullWidth disabled={!onSale} onClick={onBuy}>
        Get tickets
      </Button>
      {onAccess && (
        <div className="mt-4">
          <TicketAccessLink onAccess={onAccess} />
        </div>
      )}
      <button
        type="button"
        onClick={onRecover}
        className="ev-muted mt-3 w-full text-center text-xs underline underline-offset-4"
      >
        Lost your tickets?
      </button>
    </div>
  );
}

/** Phone: the same action, pinned like the RSVP bar. */
export function TicketMobileBar({
  slug,
  onBuy,
  onAccess,
}: {
  slug: string;
  onBuy: () => void;
  onAccess?: () => void;
}) {
  const query = usePublicTypes(slug);
  const onSale = (query.data?.ticketTypes ?? []).some(
    (t) => t.saleState === "on_sale",
  );

  return (
    <RsvpBar>
      <div className="p-1">
        <Button fullWidth disabled={!onSale} onClick={onBuy}>
          {onSale ? "Get tickets" : "Tickets not on sale"}
        </Button>
      </div>
      {onAccess && (
        <div className="px-2 pb-1 pt-2">
          <TicketAccessLink onAccess={onAccess} />
        </div>
      )}
    </RsvpBar>
  );
}

/**
 * The organiser's preview of the ticket box, from the types set up in the
 * create form. Nothing is on sale yet, so the button only explains that.
 */
export function TicketPreview({
  types,
  onBuy,
}: {
  types: { name: string; description?: string | null; priceKobo: number }[];
  onBuy: () => void;
}) {
  return (
    <div>
      <p className="ev-rsvp-label">Tickets</p>
      {types.length === 0 ? (
        <p className="ev-muted mt-2 text-sm">Your ticket types will show here.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {types.map((t, i) => (
            <li key={`${t.name}-${i}`} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold">{t.name}</span>
                <span className="shrink-0 tabular-nums">{naira(t.priceKobo)}</span>
              </div>
              {t.description && <p className="ev-muted mt-0.5 text-xs">{t.description}</p>}
            </li>
          ))}
        </ul>
      )}
      <Button className="mt-4" fullWidth onClick={onBuy}>
        Get tickets
      </Button>
    </div>
  );
}
