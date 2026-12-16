"use client";

import { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { describeError } from "@/lib/http/errorMessage";
import type { MemoryLayout, MemoryPhoto, MemoryStyle, MemoryStyleInput } from "@/lib/types/memory";

const LAYOUTS: { id: MemoryLayout; name: string; about: string }[] = [
  { id: "grid", name: "Grid", about: "The standard wall of photos" },
  { id: "prints", name: "Prints", about: "Like photos on a table" },
  { id: "film", name: "Film strip", about: "One strip to scroll through" },
];

/** A small drawing of each layout. */
function Sketch({ layout }: { layout: MemoryLayout }) {
  if (layout === "prints")
    return (
      <span aria-hidden className="flex h-14 items-center justify-center gap-2">
        {["-rotate-6", "rotate-3", "-rotate-2"].map((tilt) => (
          <span key={tilt} className={`bg-white p-1 pb-2.5 shadow-md ${tilt}`}>
            <span className="block size-6 bg-neutral-300" />
          </span>
        ))}
      </span>
    );
  if (layout === "film")
    return (
      <span aria-hidden className="flex h-14 items-center">
        <span className="flex w-full gap-1 border-y-[6px] border-dashed border-neutral-500 bg-neutral-950 p-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-7 flex-1 bg-neutral-600" />
          ))}
        </span>
      </span>
    );
  return (
    <span aria-hidden className="grid h-14 grid-cols-3 gap-1">
      {["row-span-2", "", "row-span-2", ""].map((span, i) => (
        <span key={i} className={`rounded-sm bg-foreground/20 ${span}`} />
      ))}
    </span>
  );
}

/**
 * Customisable Memories: the host's own look for this event's gallery. Plus and
 * Pro save it; on Free the same dialog shows what it is and where to get it. The
 * API checks the plan on every save, so this is only the way in.
 */
export default function CustomiseGalleryDialog({
  eventName,
  photos,
  style,
  included,
  onSave,
  onClose,
}: {
  eventName: string;
  photos: MemoryPhoto[];
  style: MemoryStyle | null;
  /** The organiser's plan includes Customisable Memories. */
  included: boolean;
  /** `null` goes back to the standard look. */
  onSave: (style: MemoryStyleInput | null) => Promise<unknown>;
  onClose: () => void;
}) {
  const [layout, setLayout] = useState<MemoryLayout>(style?.layout ?? "grid");
  const [title, setTitle] = useState(style?.title ?? "");
  const [message, setMessage] = useState(style?.message ?? "");
  const [openingId, setOpeningId] = useState(style?.openingPhoto?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The chosen photo may be further back than the page of photos loaded here.
  const saved = style?.openingPhoto;
  const choices = saved && !photos.some((p) => p.id === saved.id) ? [saved, ...photos] : photos;

  const save = async (next: MemoryStyleInput | null, done: string) => {
    setBusy(true);
    setError("");
    try {
      await onSave(next);
      toast.success(done);
      onClose();
    } catch (cause) {
      setError(describeError(cause, "We couldn’t save this look. Please try again."));
      setBusy(false);
    }
  };

  return (
    <Modal title="Customise gallery" onClose={onClose}>
      {included ? (
        <p className="text-sm text-muted-foreground">
          Choose how guests see this event’s Memories. Photos and settings stay as they are.
        </p>
      ) : (
        <div className="rounded-panel border border-border bg-dashboard p-4">
          <p className="text-sm font-semibold">Included with Plus and Pro</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Give this gallery its own layout, title, opening photo and a message to your guests. Your Memories
            gallery itself stays free.
          </p>
          <Button href="/settings/plan" size="sm" className="mt-3">
            See plans
          </Button>
        </div>
      )}

      <fieldset disabled={!included || busy} className="mt-5 min-w-0 space-y-5 disabled:opacity-60">
        <legend className="sr-only">Gallery look</legend>
        <div role="radiogroup" aria-label="Layout" className="grid grid-cols-3 gap-2.5">
          {LAYOUTS.map((l) => (
            <label
              key={l.id}
              className="flex cursor-pointer flex-col gap-2 rounded-panel border border-border bg-dashboard p-3 transition hover:border-muted-foreground has-[:checked]:border-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
            >
              <input
                type="radio"
                name="memories-layout"
                value={l.id}
                checked={layout === l.id}
                onChange={() => setLayout(l.id)}
                className="sr-only"
              />
              <Sketch layout={l.id} />
              <span>
                <span className="block text-sm font-semibold">{l.name}</span>
                <span className="block text-xs text-muted-foreground">{l.about}</span>
              </span>
            </label>
          ))}
        </div>

        <Input
          label="Gallery title"
          value={title}
          maxLength={60}
          placeholder={eventName}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Textarea
          label="Message to your guests"
          value={message}
          maxLength={200}
          rows={3}
          placeholder="Thank you for coming. Add your favourite photo of the day."
          onChange={(e) => setMessage(e.target.value)}
        />

        <div>
          <p className="text-sm font-medium">Opening photo</p>
          {choices.length ? (
            <div role="radiogroup" aria-label="Opening photo" className="mt-2 flex gap-2 overflow-x-auto p-1">
              {[null, ...choices].map((photo) => (
                <label
                  key={photo?.id ?? "none"}
                  className="relative grid size-16 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-field border border-border bg-muted text-xs font-semibold has-[:checked]:outline-2 has-[:checked]:outline-offset-1 has-[:checked]:outline-foreground"
                >
                  <input
                    type="radio"
                    name="memories-opening"
                    value={photo?.id ?? ""}
                    checked={openingId === (photo?.id ?? "")}
                    onChange={() => setOpeningId(photo?.id ?? "")}
                    aria-label={photo ? `Photo by ${photo.uploadedBy}` : "No opening photo"}
                    className="sr-only"
                  />
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.thumbnailUrl || photo.url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    "None"
                  )}
                </label>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Once there are photos in the gallery you can open it with one of them.
            </p>
          )}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        {style && (
          <Button
            variant="ghost"
            className="mr-auto"
            disabled={busy}
            onClick={() => void save(null, "Your gallery is back to the standard look.")}
          >
            Use standard look
          </Button>
        )}
        <Button variant="outline" disabled={busy} onClick={onClose}>
          {included ? "Cancel" : "Close"}
        </Button>
        {included && (
          <Button
            disabled={busy}
            onClick={() =>
              void save(
                {
                  layout,
                  title: title.trim() || null,
                  message: message.trim() || null,
                  openingPhotoId: openingId || null,
                },
                "Gallery updated.",
              )
            }
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        )}
      </div>
    </Modal>
  );
}
