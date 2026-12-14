"use client";

import Select from "@/components/ui/Select";
import { usePlan } from "@/hooks/usePlan";
import { Toggle } from "./controls";
import type { EventDraft, Update } from "./draft";

/**
 * Memories settings. The photo allowance isn't a choice: the organiser's plan
 * sets it (2 MB each), and they add packs of 100 or 300 from the event
 * whenever they like, so there is nothing here to cap or clamp.
 */
export default function MemoriesSettings({
  draft,
  update,
}: {
  draft: EventDraft;
  update: Update;
}) {
  const { summary } = usePlan();
  // Editing: what the event has. Creating: what the plan gives.
  const photos = draft.memoriesPhotoLimit ?? summary?.memoriesPhotosPerNewEvent;

  return (
    <section className="border-t border-border pt-5" aria-labelledby="memories-settings-title">
      <h3 id="memories-settings-title" className="text-sm font-semibold">
        Event memories
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        One shared album for guests to revisit and contribute photos.
      </p>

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
              update("memoriesAccess", event.target.value as EventDraft["memoriesAccess"])
            }
          >
            <option value="invitees">Anyone with the event link</option>
            <option value="public">Anyone with the gallery link</option>
          </Select>

          <Select
            label="Photos each guest can add"
            value={draft.memoriesPhotosPerGuest}
            onChange={(event) =>
              update("memoriesPhotosPerGuest", Number(event.target.value) as 1 | 2)
            }
          >
            <option value={1}>1 photo per guest</option>
            <option value={2}>2 photos per guest</option>
          </Select>

          <p className="text-2xs leading-relaxed text-muted-foreground">
            {photos ? `${photos} photos are` : "Your plan’s photos are"} included, shared by all guests, up to 2 MB each. Need more? Add 100
            or 300 photos from the event any time, before or during the event.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Guests won’t be able to contribute photos.</p>
      )}
    </section>
  );
}
