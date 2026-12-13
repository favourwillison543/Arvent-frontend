"use client";

import { useState } from "react";
import { X } from "lucide-react";

import Button from "@/components/ui/Button";
import {
  naira,
  type TicketType,
  type TicketTypeInput,
} from "@/lib/api/billing";

import TicketTypeDialog from "./TicketTypeDialog";

/**
 * Ticket types chosen while the event is being created. Nothing is sent yet:
 * they are created with the event (or, past the 30 included seats, once the
 * extra seats are paid for).
 */
export default function DraftTicketTypes({
  types,
  onChange,
}: {
  types: TicketTypeInput[];
  onChange: (types: TicketTypeInput[]) => void;
}) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const current = typeof editing === "number" ? types[editing] : undefined;

  return (
    <div className="mt-3 space-y-2 pl-8">
      {types.length > 0 && (
        <ul className="divide-y divide-border rounded-field border border-border">
          {types.map((t, i) => (
            <li
              key={`${t.name}-${i}`}
              className="flex items-center gap-2 px-3 py-2 text-sm"
            >
              <button
                type="button"
                onClick={() => setEditing(i)}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate font-semibold">{t.name}</span>
                <span className="text-2xs text-muted-foreground">
                  {naira(t.priceKobo)} · {t.quantityTotal} tickets
                </span>
              </button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Remove ${t.name}`}
                onClick={() => onChange(types.filter((_, j) => j !== i))}
              >
                <X className="size-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
        {types.length ? "Add another ticket type" : "Add ticket type"}
      </Button>

      {editing !== null && (
        <TicketTypeDialog
          type={
            current &&
            ({
              ...current,
              quantitySold: 0,
              quantityReserved: 0,
            } as unknown as TicketType)
          }
          onSave={async (input) => {
            onChange(
              editing === "new"
                ? [...types, input]
                : types.map((t, j) => (j === editing ? input : t)),
            );
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
