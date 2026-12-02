"use client";

import { useEffect } from "react";

import Select from "@/components/ui/Select";
import { usePlan } from "@/hooks/usePlan";
import { Toggle } from "./controls";
import type { EventDraft, Update } from "./draft";

const MB = 1024 * 1024;

const storageOptions = [
  { bytes: 256 * MB, label: "256 MB" },
  { bytes: 500 * MB, label: "500 MB" },
  { bytes: 1024 * MB, label: "1 GB" },
  { bytes: 2048 * MB, label: "2 GB" },
];

const photoOptions = [20, 50, 100];

/**
 * Memories settings, limited to what the organiser's plan allows (free: 500 MB,
 * 20 photos). Only allowed values are offered, an out-of-range saved value is
 * pulled back to the cap, and the API validates the same limits.
 */
export default function MemoriesSettings({
  draft,
  update,
}: {
  draft: EventDraft;
  update: Update;
}) {
  const { plan, memoriesCaps } = usePlan();
  const storage = storageOptions.filter((o) => o.bytes <= memoriesCaps.maxStorageBytes);
  const photos = photoOptions.filter((n) => memoriesCaps.maxPhotos === null || n <= memoriesCaps.maxPhotos);
  const maxStorage = storage[storage.length - 1]?.bytes ?? memoriesCaps.maxStorageBytes;
  const maxPhotos = photos[photos.length - 1] ?? memoriesCaps.maxPhotos ?? 20;

  // A value saved before these limits (or picked on another plan) is clamped, not sent as-is.
  useEffect(() => {
    if (draft.memoriesStorageLimitBytes !== undefined && draft.memoriesStorageLimitBytes > maxStorage) {
      update("memoriesStorageLimitBytes", maxStorage);
    }
    if (draft.memoriesPhotoLimit !== undefined && draft.memoriesPhotoLimit > maxPhotos) {
      update("memoriesPhotoLimit", maxPhotos);
    }
  }, [draft.memoriesStorageLimitBytes, draft.memoriesPhotoLimit, maxStorage, maxPhotos, update]);

  return (
    <section
      className="border-t border-border pt-5"
      aria-labelledby="memories-settings-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id="memories-settings-title" className="text-sm font-semibold">
            Event memories
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            One shared album for guests to revisit and contribute photos.
          </p>
        </div>
      </div>

      <Toggle
        label="Allow guests to contribute photos"
        checked={Boolean(draft.memoriesEnabled)}
        onChange={(v) => update("memoriesEnabled", v)}
      />

      {draft.memoriesEnabled ? (
        <div className="mt-4 space-y-3">
          <Select
            label="Who can open the gallery?"
            value={draft.memoriesAccess}
            onChange={(event) =>
              update(
                "memoriesAccess",
                event.target.value as EventDraft["memoriesAccess"],
              )
            }
          >
            <option value="invitees">Anyone with the event link</option>
            <option value="public">Anyone with the gallery link</option>
          </Select>

          <Select
            label="Shared photo storage"
            value={Math.min(draft.memoriesStorageLimitBytes ?? maxStorage, maxStorage)}
            onChange={(event) =>
              update("memoriesStorageLimitBytes", Number(event.target.value))
            }
          >
            {storage.map((option) => (
              <option key={option.bytes} value={option.bytes}>
                {option.label} per event
              </option>
            ))}
          </Select>

          <Select
            label="Total photo slots for this event"
            value={Math.min(draft.memoriesPhotoLimit ?? maxPhotos, maxPhotos)}
            onChange={(event) =>
              update("memoriesPhotoLimit", Number(event.target.value))
            }
          >
            {photos.map((limit) => (
              <option key={limit} value={limit}>
                {limit} photos shared by all guests
              </option>
            ))}
          </Select>

          <Select
            label="Photos each guest can add"
            value={draft.memoriesPhotosPerGuest}
            onChange={(event) =>
              update(
                "memoriesPhotosPerGuest",
                Number(event.target.value) as 1 | 2,
              )
            }
          >
            <option value={1}>1 photo per guest</option>
            <option value={2}>2 photos per guest</option>
          </Select>

          <p className="text-2xs leading-relaxed text-muted-foreground">
            The photo slots are shared across guests. Max 20 MB per photo.
            {plan === "free" && " The free plan includes up to 500 MB and 20 photos per event."}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Guests won’t be able to contribute photos.
        </p>
      )}
    </section>
  );
}
