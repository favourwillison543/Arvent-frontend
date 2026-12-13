"use client";

import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import {
  naira,
  type SaleState,
  type TicketType,
  type ticketing,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

const STATE: Record<SaleState, string> = {
  on_sale: "On sale",
  not_started: "Not on sale yet",
  ended: "Sales ended",
  sold_out: "Sold out",
  inactive: "Stopped",
};

type Types = {
  data?: Awaited<ReturnType<typeof ticketing.types>>;
  isLoading: boolean;
  error: unknown;
};

/** The organiser's ticket types, with edit, stop/resume and remove. */
export default function TicketTypeList({
  types,
  readOnly,
  busy,
  setEditing,
  toggle,
  setRemoving,
}: {
  types: Types;
  readOnly: boolean;
  busy: boolean;
  setEditing: (type: TicketType | "new") => void;
  toggle: (type: TicketType) => Promise<void>;
  setRemoving: (type: TicketType) => void;
}) {
  const list = types.data?.ticketTypes ?? [];
  return (
    <section>
      <SectionHeader
        title="Ticket types"
        description={
          types.data && types.data.capacity !== null
            ? `${types.data.ticketAllocation} of ${types.data.capacity} seats allocated to tickets.`
            : "What guests can buy."
        }
        actions={
          !readOnly ? (
            <Button size="sm" onClick={() => setEditing("new")}>
              Add ticket type
            </Button>
          ) : null
        }
      />

      {types.isLoading ? (
        <SkeletonRows count={2} className="mt-4" />
      ) : types.error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {describeError(types.error, "We couldn’t load the ticket types.")}
        </p>
      ) : list.length === 0 ? (
        <p className="mt-4 rounded-panel border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No ticket types yet. Add one to start selling.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-panel border border-border bg-surface">
          {list.map((type) => (
            <li
              key={type.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {type.name} · {naira(type.priceKobo)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {type.quantitySold} sold · {type.quantityAvailable} left of{" "}
                  {type.quantityTotal} ·{" "}
                  {type.archivedAt ? "Archived" : STATE[type.saleState]}
                </p>
              </div>
              {!readOnly && !type.archivedAt && (
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setEditing(type)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void toggle(type)}
                  >
                    {type.isActive ? "Stop sales" : "Resume"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => setRemoving(type)}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
