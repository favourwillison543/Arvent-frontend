"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SkeletonRows } from "@/components/ui/Skeleton";
import {
  checkout,
  naira,
  type PublicTicketType,
  type TicketOrder,
} from "@/lib/api/billing";
import { useOnReturn } from "@/hooks/useOnReturn";
import { describeError } from "@/lib/http/errorMessage";
import { isAlreadyPaid } from "@/lib/http/errors";
import { createIntent } from "@/lib/http/intent";
import { usePublicTypes } from "./publicTypes";

type Step = "pick" | "details" | "review";

/**
 * Pick → who's coming → reserve (the API prices it and holds the tickets for
 * 15 minutes) → Paystack. Each ticket carries its holder's name; the buyer is
 * only a holder if they name themselves.
 */
export function TicketCheckout({
  slug,
  onClose,
}: {
  slug: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const query = usePublicTypes(slug);
  const types = (query.data?.ticketTypes ?? []).filter(
    (t) => t.saleState === "on_sale",
  );

  const [step, setStep] = useState<Step>("pick");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [buyer, setBuyer] = useState({ name: "", email: "", phone: "" });
  const [holders, setHolders] = useState<Record<string, string[]>>({});
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [intent] = useState(createIntent);
  useOnReturn(() => setBusy(false));

  const chosen = types.filter((t) => (counts[t.id] ?? 0) > 0);
  const total = chosen.reduce((n, t) => n + counts[t.id], 0);

  const setCount = (type: PublicTicketType, next: number) => {
    const value = Math.max(0, Math.min(type.maxSelectable, next));
    setCounts((c) => ({ ...c, [type.id]: value }));
    setHolders((h) => ({
      ...h,
      [type.id]: Array.from({ length: value }, (_, i) => h[type.id]?.[i] ?? ""),
    }));
  };

  const holderName = (typeId: string, index: number) =>
    holders[typeId]?.[index] ?? "";
  const setHolder = (typeId: string, index: number, name: string) =>
    setHolders((h) => {
      const list = [...(h[typeId] ?? [])];
      list[index] = name;
      return { ...h, [typeId]: list };
    });

  const detailsReady =
    buyer.name.trim() &&
    /^\S+@\S+\.\S+$/.test(buyer.email.trim()) &&
    chosen.every((t) =>
      Array.from({ length: counts[t.id] }, (_, i) =>
        holderName(t.id, i).trim(),
      ).every(Boolean),
    );

  const reserve = async () => {
    setBusy(true);
    setError("");
    try {
      const input = {
        purchaserName: buyer.name.trim(),
        purchaserEmail: buyer.email.trim(),
        purchaserPhone: buyer.phone.trim() || null,
        items: chosen.map((t) => ({
          ticketTypeId: t.id,
          holders: Array.from({ length: counts[t.id] }, (_, i) => ({
            name: holderName(t.id, i).trim(),
          })),
        })),
      };
      const answer = await checkout.createOrder(slug, input, intent.key(input));
      intent.done();
      setOrder(answer.order);
      setStep("review");
    } catch (cause) {
      setError(
        describeError(
          cause,
          "We couldn’t hold those tickets. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    if (!order) return;
    setBusy(true);
    setError("");
    try {
      const { authorizationUrl } = await checkout.pay(order.reference);
      window.location.assign(authorizationUrl);
    } catch (cause) {
      // Paid in another tab or before the page dropped: show the tickets instead.
      if (isAlreadyPaid(cause)) {
        router.push(`/orders/${order.reference}/complete`);
        return;
      }
      setError(
        describeError(cause, "We couldn’t open the payment page. Please try again."),
      );
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Get tickets"
      onClose={onClose}
      onBack={step === "details" && !busy ? () => setStep("pick") : undefined}
    >
      {step === "pick" &&
        (query.isLoading ? (
          <SkeletonRows count={2} />
        ) : types.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No tickets are on sale right now.
          </p>
        ) : (
          <ul className="space-y-3">
            {types.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-3 rounded-panel border border-border p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-sm tabular-nums text-muted-foreground">
                    {naira(t.priceKobo)}
                    {t.maxSelectable > 1
                      ? ` · up to ${t.maxSelectable} per order`
                      : " · 1 per order"}
                  </p>
                  {t.description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t.description}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={`One fewer ${t.name}`}
                    disabled={!counts[t.id]}
                    onClick={() => setCount(t, (counts[t.id] ?? 0) - 1)}
                  >
                    <Minus aria-hidden className="size-4" />
                  </Button>
                  <span className="w-6 text-center font-semibold tabular-nums">
                    {counts[t.id] ?? 0}
                  </span>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={`One more ${t.name}`}
                    disabled={(counts[t.id] ?? 0) >= t.maxSelectable}
                    onClick={() => setCount(t, (counts[t.id] ?? 0) + 1)}
                  >
                    <Plus aria-hidden className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ))}

      {step === "details" && (
        <div className="space-y-4">
          <Input
            label="Your name"
            autoComplete="name"
            value={buyer.name}
            onChange={(e) => setBuyer({ ...buyer, name: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            hint="Your tickets are sent here."
            value={buyer.email}
            onChange={(e) => setBuyer({ ...buyer, email: e.target.value })}
          />
          <Input
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            value={buyer.phone}
            onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })}
          />
          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold">Who is each ticket for?</p>
            <p className="text-xs text-muted-foreground">
              Every ticket gets its own pass in that person’s name.
            </p>
            <div className="mt-3 space-y-3">
              {chosen.map((t) =>
                Array.from({ length: counts[t.id] }, (_, i) => (
                  <Input
                    key={`${t.id}-${i}`}
                    label={`${t.name} ${counts[t.id] > 1 ? i + 1 : ""}`.trim()}
                    placeholder="Full name"
                    value={holderName(t.id, i)}
                    onChange={(e) => setHolder(t.id, i, e.target.value)}
                  />
                )),
              )}
            </div>
            {buyer.name.trim() && chosen[0] && !holderName(chosen[0].id, 0) && (
              <button
                type="button"
                className="mt-2 text-xs font-semibold underline underline-offset-4"
                onClick={() => setHolder(chosen[0].id, 0, buyer.name.trim())}
              >
                The first ticket is for me
              </button>
            )}
          </div>
        </div>
      )}

      {step === "review" && order && (
        <div className="space-y-3">
          <ul className="space-y-1.5 text-sm">
            {order.items.map((item) => (
              <li
                key={item.ticketTypeId}
                className="flex justify-between gap-3"
              >
                <span>
                  {item.quantity} × {item.ticketType}
                </span>
                <span className="tabular-nums">
                  {naira(item.lineTotalKobo)}
                </span>
              </li>
            ))}
          </ul>
          {order.buyerChargeKobo > 0 && (
            <ul className="space-y-1.5 border-t border-border pt-3 text-sm text-muted-foreground">
              <li className="flex justify-between gap-3">
                <span>Tickets</span>
                <span className="tabular-nums">
                  {naira(order.subtotalKobo)}
                </span>
              </li>
              <li className="flex justify-between gap-3">
                <span>
                  {order.buyerChargeLabel ?? "Arvent service charge"} (once per
                  order)
                </span>
                <span className="tabular-nums">
                  {naira(order.buyerChargeKobo)}
                </span>
              </li>
            </ul>
          )}
          <p className="flex justify-between gap-3 border-t border-border pt-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{naira(order.totalKobo)}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Your tickets are held for a few minutes while you pay. Order{" "}
            {order.reference}.
          </p>
        </div>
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
        {step === "pick" && (
          <Button disabled={total === 0} onClick={() => setStep("details")}>
            Continue
          </Button>
        )}
        {step === "details" && (
          <Button
            disabled={busy || !detailsReady}
            onClick={() => void reserve()}
          >
            {busy ? "Holding tickets…" : "Continue to payment"}
          </Button>
        )}
        {step === "review" && order && (
          <Button disabled={busy} onClick={() => void pay()}>
            {busy ? "Opening secure checkout…" : `Pay ${naira(order.totalKobo)}`}
          </Button>
        )}
      </div>
    </Modal>
  );
}
