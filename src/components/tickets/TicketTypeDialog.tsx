"use client";

import { useState } from "react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import type { TicketType, TicketTypeInput } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

/** "5,000.50" → 500050. Whole kobo only; anything else is `null`. */
export function koboFrom(value: string): number | null {
  const clean = value.replace(/[,\s₦]/g, "");
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** ISO → the value a `datetime-local` input shows, in the browser's zone. */
function localInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const isoFrom = (local: string) =>
  local ? new Date(local).toISOString() : null;

/**
 * Create or edit one ticket type. The API validates everything again: price
 * ₦100–₦10,000,000, quantity within the event's seats, never below what is
 * already sold. A price change applies to new orders only.
 */
export default function TicketTypeDialog({
  type,
  onSave,
  onClose,
}: {
  type?: TicketType;
  /** Resolves to `false` when nothing was saved yet, so the form stays open as it is. */
  onSave: (input: TicketTypeInput) => Promise<unknown>;
  onClose: () => void;
}) {
  const [name, setName] = useState(type?.name ?? "");
  const [description, setDescription] = useState(type?.description ?? "");
  const [price, setPrice] = useState(type ? String(type.priceKobo / 100) : "");
  const [quantity, setQuantity] = useState(
    type ? String(type.quantityTotal) : "",
  );
  const [maxPerOrder, setMaxPerOrder] = useState(
    String(type?.maxPerOrder ?? 10),
  );
  const [salesStart, setSalesStart] = useState(
    localInput(type?.salesStartAt ?? null),
  );
  const [salesEnd, setSalesEnd] = useState(
    localInput(type?.salesEndAt ?? null),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const priceKobo = koboFrom(price);
  const qty = Number(quantity);
  const perOrder = Number(maxPerOrder);
  const sold = (type?.quantitySold ?? 0) + (type?.quantityReserved ?? 0);

  const problems = {
    price:
      price && (priceKobo === null || priceKobo < 10_000)
        ? "Enter a price of at least ₦100."
        : "",
    quantity:
      quantity && (!Number.isInteger(qty) || qty < Math.max(1, sold))
        ? sold > 0
          ? `At least ${sold}: that many are already sold or held.`
          : "Enter how many tickets are for sale."
        : "",
    maxPerOrder:
      !Number.isInteger(perOrder) || perOrder < 1 || perOrder > 50
        ? "Between 1 and 50."
        : "",
    salesEnd:
      salesStart && salesEnd && new Date(salesEnd) <= new Date(salesStart)
        ? "Sales must end after they start."
        : "",
  };

  const ready =
    name.trim() &&
    priceKobo !== null &&
    quantity &&
    !Object.values(problems).some(Boolean);

  const save = async () => {
    if (!ready || priceKobo === null) return;
    setBusy(true);
    setError("");
    try {
      const saved = await onSave({
        name: name.trim(),
        description: description.trim() || null,
        priceKobo,
        quantityTotal: qty,
        maxPerOrder: perOrder,
        salesStartAt: isoFrom(salesStart),
        salesEndAt: isoFrom(salesEnd),
      });
      if (saved === false) setBusy(false);
      else onClose();
    } catch (cause) {
      setError(describeError(cause, "We couldn’t save this ticket type."));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={type ? "Edit ticket type" : "Add ticket type"}
      onClose={onClose}
    >
      <div className="space-y-4">
        <Input
          label="Name"
          placeholder="Regular, VIP, Early bird…"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Textarea
          label="Description (optional)"
          maxLength={1000}
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Price (₦)"
            inputMode="decimal"
            placeholder="5000"
            value={price}
            error={problems.price}
            hint={
              type && type.quantitySold > 0
                ? "Applies to new orders only."
                : undefined
            }
            onChange={(e) => setPrice(e.target.value)}
          />
          <Input
            label="Tickets for sale"
            type="number"
            inputMode="numeric"
            min={Math.max(1, sold)}
            value={quantity}
            error={problems.quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
        <Input
          label="Most tickets in one order"
          type="number"
          inputMode="numeric"
          min={1}
          max={50}
          value={maxPerOrder}
          error={problems.maxPerOrder}
          onChange={(e) => setMaxPerOrder(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Sales start (optional)"
            type="datetime-local"
            value={salesStart}
            onChange={(e) => setSalesStart(e.target.value)}
          />
          <Input
            label="Sales end (optional)"
            type="datetime-local"
            value={salesEnd}
            error={problems.salesEnd}
            hint="Sales always stop when the event ends."
            onChange={(e) => setSalesEnd(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy || !ready} onClick={() => void save()}>
          {busy ? "Saving…" : type ? "Save changes" : "Add ticket type"}
        </Button>
      </div>
    </Modal>
  );
}
