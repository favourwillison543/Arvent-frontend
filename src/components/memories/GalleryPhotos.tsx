import { X } from "lucide-react";
import Image from "next/image";

import type { MemoryLayout } from "@/lib/types/memory";

export type MemoryPhoto = {
  id: string;
  src: string;
  name: string;
  size: number;
  uploadedBy: string;
};

/**
 * The gallery's own words for a photo. The public answer does not always carry
 * `fileName`, and `next/image` refuses an empty `alt` ("Image is missing
 * required alt property"), so a nameless photo gets a sentence that still
 * describes it instead of nothing.
 */
export function photoLabel(photo: MemoryPhoto, eventName: string) {
  return photo.name?.trim() || `Photo shared in ${eventName}`;
}

/** Prints lie slightly askew, the same way every time a photo is drawn. */
const TILT = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];

/** The strip's perforations, drawn in CSS so they cost no image. */
const HOLES = {
  backgroundImage: "radial-gradient(circle at center, rgb(255 255 255 / 0.85) 0 3px, transparent 3.5px)",
  backgroundSize: "18px 100%",
} as const;

type Props = {
  photos: MemoryPhoto[];
  eventName: string;
  onOpen: (photo: MemoryPhoto) => void;
  /** Organiser only: removes a photo. */
  onRemove?: (photo: MemoryPhoto) => void;
};

function Remove({ photo, label, onRemove }: { photo: MemoryPhoto; label: string; onRemove: Props["onRemove"] }) {
  if (!onRemove) return null;
  return (
    <button
      type="button"
      onClick={() => onRemove(photo)}
      aria-label={`Remove ${label}`}
      className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-black/60 text-white opacity-100 transition sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100"
    >
      <X className="size-4" aria-hidden />
    </button>
  );
}

/** The album's photos in the layout the host chose; `grid` is the standard look. */
export default function GalleryPhotos({ layout, ...props }: Props & { layout: MemoryLayout }) {
  if (layout === "prints") return <Prints {...props} />;
  if (layout === "film") return <Film {...props} />;
  return <Grid {...props} />;
}

function Grid({ photos, eventName, onOpen, onRemove }: Props) {
  return (
    <div className="mt-7 columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
      {photos.map((photo) => {
        const label = photoLabel(photo, eventName);

        return (
          <article
            key={photo.id}
            className="group relative mb-3 break-inside-avoid overflow-hidden rounded-panel border border-border bg-muted sm:mb-4"
          >
            <button
              type="button"
              onClick={() => onOpen(photo)}
              aria-label={`View ${label}`}
              className="block w-full text-left"
            >
              <Image
                src={photo.src}
                alt={label}
                width={900}
                height={1100}
                unoptimized
                className="h-auto max-h-[30rem] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-12 text-white opacity-0 transition group-hover:opacity-100">
                <span className="block truncate text-sm font-semibold">
                  {label}
                </span>
                <span className="mt-1 block text-xs text-white/75">
                  Added by {photo.uploadedBy}
                </span>
              </span>
            </button>
            <Remove photo={photo} label={label} onRemove={onRemove} />
          </article>
        );
      })}
    </div>
  );
}

/** Printed photos on a table: white border, the sharer's name written underneath. */
function Prints({ photos, eventName, onOpen, onRemove }: Props) {
  return (
    <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-7 px-1 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-9 lg:grid-cols-4">
      {photos.map((photo, i) => {
        const label = photoLabel(photo, eventName);

        return (
          <article
            key={photo.id}
            className={`group relative bg-white p-2 pb-0 text-neutral-800 shadow-lg transition duration-200 hover:z-10 hover:rotate-0 motion-reduce:transition-none sm:p-3 sm:pb-0 ${TILT[i % TILT.length]}`}
          >
            <button
              type="button"
              onClick={() => onOpen(photo)}
              aria-label={`View ${label}`}
              className="block w-full text-left"
            >
              <Image
                src={photo.src}
                alt={label}
                width={700}
                height={700}
                unoptimized
                className="aspect-square w-full object-cover"
              />
              <span className="block truncate py-2.5 text-center text-xs font-medium sm:py-3 sm:text-sm">
                {photo.uploadedBy}
              </span>
            </button>
            <Remove photo={photo} label={label} onRemove={onRemove} />
          </article>
        );
      })}
    </div>
  );
}

/** One strip of film that scrolls sideways, every frame the same height. */
function Film({ photos, eventName, onOpen, onRemove }: Props) {
  return (
    <div
      className="mt-7 overflow-x-auto bg-neutral-950 text-white"
      role="region"
      aria-label="Photos, scroll sideways"
      tabIndex={0}
    >
      <div className="w-max min-w-full">
        <div aria-hidden className="h-6" style={HOLES} />
        <div className="flex gap-2 px-2">
          {photos.map((photo, i) => {
            const label = photoLabel(photo, eventName);

            return (
              <article key={photo.id} className="group relative shrink-0">
                <button
                  type="button"
                  onClick={() => onOpen(photo)}
                  aria-label={`View ${label}`}
                  className="block text-left"
                >
                  <Image
                    src={photo.src}
                    alt={label}
                    width={900}
                    height={700}
                    unoptimized
                    className="h-64 w-auto min-w-40 max-w-[80vw] object-cover sm:h-96"
                  />
                  <span className="flex justify-between gap-4 px-1 py-1.5 text-2xs text-white/70">
                    <span className="max-w-40 truncate">{photo.uploadedBy}</span>
                    <span className="tabular-nums">{i + 1}</span>
                  </span>
                </button>
                <Remove photo={photo} label={label} onRemove={onRemove} />
              </article>
            );
          })}
        </div>
        <div aria-hidden className="h-6" style={HOLES} />
      </div>
    </div>
  );
}
