"use client";

import { Download } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { ART } from "@/components/create-event/posterDesigns";
import { fonts } from "@/components/create-event/themes";
import { saveBlob } from "@/lib/utils/download";
import type { PassStyle } from "@/lib/types/event";

import { qrPath } from "./qr";
import { ticketPng } from "./ticketImage";
import { posterFor, ticketPaint, WAVES } from "./ticketPaint";

export type TicketCardProps = {
  eventName: string;
  typeName: string;
  holderName: string;
  reference: string;
  status: string;
  when?: string;
  where?: string;
  price?: string;
  image?: string | null;
  /** The theme of the page around it, when the organiser chose no other. */
  themeId?: string;
  /** The invitation's poster, for events without a picture of their own. */
  posterId?: string;
  /** The invitation's font, when the organiser chose no other for tickets. */
  fontId?: string;
  style?: PassStyle | null;
  /** A free event's guest pass is the same card with its own words. */
  kind?: "ticket" | "pass";
  /** What the stub says under the code. */
  admit?: string;
  /** Off for the organiser's preview, and for tickets that no longer admit anyone. */
  download?: boolean;
};

/**
 * One ticket with a tear-off stub, printed in the event's colour: the strongest
 * colour of its theme, or the organiser's accent. Wide where there is room, and
 * upright on a phone. Used on the buyer's order page, for guest passes, and as the
 * live preview in the Tickets tab, so what the organiser sees is what people get.
 */
export default function TicketCard({
  eventName,
  typeName,
  holderName,
  reference,
  status,
  when,
  where,
  price,
  image,
  themeId,
  posterId,
  fontId,
  style,
  kind = "ticket",
  admit = "Admit one",
  download = false,
}: TicketCardProps) {
  const card = useRef<HTMLElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const [saving, setSaving] = useState(false);

  const font = (fonts.find((f) => f.id === (style?.fontId ?? fontId)) ?? fonts[0]).className;
  const noun = kind === "pass" ? "pass" : "ticket";
  const numberLabel = kind === "pass" ? "Pass no." : "Ticket no.";
  // An uploaded picture replaces the poster, so its colours no longer belong to the event.
  const paint = ticketPaint(style, themeId, image ? undefined : posterId);
  const showArt = style?.poster !== "hide";
  const art = showArt && image ? image : null;
  const PosterArt = showArt && !image && posterId ? ART[posterFor(posterId).id] : undefined;
  const code = qrPath(reference);

  const save = async () => {
    if (!card.current || !title.current) return;
    setSaving(true);
    try {
      const heading = getComputedStyle(title.current);
      const blob = await ticketPng({
        text: { eventName, typeName, holderName, reference, when, where, price, note: style?.note, admit, numberLabel },
        paint,
        image: art,
        drawing: drawing.current,
        fonts: {
          title: { family: heading.fontFamily, style: heading.fontStyle, weight: heading.fontWeight },
          body: getComputedStyle(card.current).fontFamily,
        },
      });
      saveBlob(`${noun}-${reference}.png`, blob);
    } catch {
      toast.error(`We couldn’t save this ${noun}. Please try again.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <article
        ref={card}
        aria-label={`${kind === "pass" ? "Guest pass" : "Ticket"} for ${holderName}`}
        className="ticket font-sans"
        style={{ "--ticket-paper": paint.paper, "--ticket-ink": paint.ink } as CSSProperties}
      >
        <div className="ticket-body">
          <div className="ticket-main">
            <Waves fill={paint.wave} />
            {art && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={art} alt="" className="ticket-art" />
            )}
            {PosterArt && (
              <svg ref={drawing} aria-hidden viewBox="0 8 100 78" preserveAspectRatio="xMidYMid slice" className="ticket-art">
                {PosterArt()}
              </svg>
            )}
            <div className="relative flex min-w-0 flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3 text-xs font-bold uppercase tracking-wider">
                <span className="min-w-0 break-words opacity-80">{typeName}</span>
                {price && <span className="shrink-0 text-sm tracking-normal">{price}</span>}
              </div>
              <p ref={title} className={`mt-2 line-clamp-3 break-words text-3xl leading-tight ${font}`}>
                {eventName}
              </p>
              {when && <p className="mt-2 text-sm font-semibold">{when}</p>}
              {where && <p className="mt-0.5 line-clamp-2 text-xs opacity-80">{where}</p>}
              <div className="mt-auto pt-4">
                <div className="ticket-box">
                  <p className="text-2xs font-bold uppercase tracking-wider opacity-80">Admit</p>
                  <p className="break-words text-base font-bold leading-snug">{holderName}</p>
                </div>
                {style?.note && <p className="mt-2 text-xs font-semibold">{style.note}</p>}
              </div>
            </div>
          </div>

          <div className="ticket-stub">
            <Waves fill={paint.wave} />
            <div className="ticket-plate">
              {code && (
                <svg viewBox="0 0 21 21" role="img" aria-label={`QR code for ${noun} ${reference}`} shapeRendering="crispEdges">
                  <path d={code} fill="currentColor" />
                </svg>
              )}
              <p className="mt-1.5 text-center text-2xs font-extrabold uppercase tracking-wider">{admit}</p>
            </div>
            <div className="relative min-w-0 text-center">
              <p className="text-2xs font-bold uppercase tracking-wider opacity-80">{numberLabel}</p>
              <p className="whitespace-nowrap font-mono text-sm font-bold tabular-nums">{reference}</p>
              <p className="mt-1 text-xs font-semibold">{status}</p>
            </div>
          </div>
        </div>
      </article>
      {download && (
        <button
          type="button"
          disabled={saving}
          onClick={() => void save()}
          aria-label={`Download ${noun} for ${holderName}`}
          className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-60"
        >
          <Download aria-hidden className="size-4" />
          {saving ? "Saving…" : `Download ${noun}`}
        </button>
      )}
    </div>
  );
}

function Waves({ fill }: { fill: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 620" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      <path d={WAVES} fill={fill} />
    </svg>
  );
}
