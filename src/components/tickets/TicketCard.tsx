import { fonts } from "@/components/create-event/themes";
import type { PassStyle } from "@/lib/types/event";

const HEX = /^#[0-9a-f]{6}$/i;

export type TicketCardProps = {
  eventName: string;
  typeName: string;
  holderName: string;
  reference: string;
  status: string;
  when?: string;
  image?: string | null;
  style?: PassStyle | null;
};

/**
 * One ticket, drawn in the organiser's ticket look: theme (from the page
 * around it), font, accent colour, classic or tear-off stub, the event image
 * and a short note. Used on the buyer's order page and as the live preview in
 * the Tickets tab, so what the organiser sees is what buyers get.
 */
export default function TicketCard({
  eventName,
  typeName,
  holderName,
  reference,
  status,
  when,
  image,
  style,
}: TicketCardProps) {
  const font = fonts.find((f) => f.id === style?.fontId)?.className ?? "font-display font-medium";
  const accent = style?.accent && HEX.test(style.accent) ? style.accent : undefined;
  const stub = style?.layout === "stub";
  const showImage = style?.poster === "show" && !!image;

  return (
    <article className="ev-panel overflow-hidden rounded-[var(--ev-r-md)]">
      {accent && <div aria-hidden className="h-1.5" style={{ background: accent }} />}
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image!} alt="" className="h-28 w-full object-cover" />
      )}
      <div className={stub ? "flex" : ""}>
        <div
          className="m-2.5 min-w-0 flex-1 rounded-[calc(var(--ev-r-md)-6px)] border px-6 py-5"
          style={{ borderColor: "var(--line)" }}
        >
          <p className="ev-rsvp-label" style={accent ? { color: accent } : undefined}>
            {typeName}
          </p>
          <p className={`mt-1 break-words text-xl ${font}`}>{holderName}</p>
          <p className="ev-muted mt-0.5 truncate text-xs">
            {[eventName, when].filter(Boolean).join(" · ")}
          </p>
          {style?.note && <p className="mt-3 text-xs font-semibold">{style.note}</p>}
          {!stub && (
            <div className="mt-4 flex items-end justify-between gap-4">
              <Reference value={reference} />
              <p className="text-xs font-semibold">{status}</p>
            </div>
          )}
        </div>
        {stub && (
          <div
            className="my-2.5 mr-2.5 flex w-32 shrink-0 flex-col justify-between border-l-2 border-dashed py-5 pl-4"
            style={{ borderColor: "var(--line)" }}
          >
            <Reference value={reference} />
            <p className="text-xs font-semibold">{status}</p>
          </div>
        )}
      </div>
    </article>
  );
}

function Reference({ value }: { value: string }) {
  return (
    <div className="min-w-0">
      <p className="ev-rsvp-label">Reference</p>
      <p className="mt-1 break-all font-mono text-base font-semibold tracking-[0.14em] tabular-nums">
        {value}
      </p>
    </div>
  );
}
