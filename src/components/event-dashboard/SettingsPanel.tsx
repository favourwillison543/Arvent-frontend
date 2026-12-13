"use client";

import { useState } from "react";

import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { themes } from "@/components/create-event/themes";
import GuestSettings from "@/components/create-event/GuestSettings";
import type { EventDraft, Update } from "@/components/create-event/draft";
import { useEvent } from "@/hooks/useEvent";
import { describeError } from "@/lib/http/errorMessage";
import type { UpdateEventInput } from "@/lib/types/event";
import { useDashboard } from "./ui";

/** Themes a pass can wear: the invitation catalogue, without the Moments cards. */
const PASS_THEMES = themes.filter((theme) => !theme.id.startsWith("moment-"));

/** Only the settings that changed, in the API's names (PATCH /events/:id). */
function changes(before: EventDraft, after: EventDraft): UpdateEventInput {
  const patch: UpdateEventInput = {};
  if (after.plusOnes !== before.plusOnes) patch.maxAdditionalGuests = after.plusOnes;
  if (after.showGuestList !== before.showGuestList) patch.showGuestCount = after.showGuestList;
  if (after.requireApproval !== before.requireApproval) patch.rsvpAccess = after.requireApproval ? "request" : "open";
  if (after.memoriesEnabled !== before.memoriesEnabled) patch.memoriesEnabled = after.memoriesEnabled;
  if (after.memoriesAccess !== before.memoriesAccess) patch.memoriesAccess = after.memoriesAccess;
  if (after.memoriesStorageLimitBytes !== before.memoriesStorageLimitBytes)
    patch.memoriesStorageLimitBytes = after.memoriesStorageLimitBytes;
  if (after.memoriesPhotoLimit !== before.memoriesPhotoLimit) patch.memoriesPhotoLimit = after.memoriesPhotoLimit;
  if (after.memoriesPhotosPerGuest !== before.memoriesPhotosPerGuest)
    patch.memoriesPhotosPerGuest = after.memoriesPhotosPerGuest;
  return patch;
}

/**
 * The event's guest and Memories settings, from the dashboard's action rail, so the
 * host doesn't have to open the whole create flow to change them. Same controls as
 * the create page; the API validates every value again.
 */
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { id, event, retry } = useDashboard();
  const { updateEvent, isUpdating } = useEvent(id);
  const [draft, setDraft] = useState<EventDraft>(event.draft);
  const savedPassTheme = event.passStyle?.themeId ?? "";
  const [passTheme, setPassTheme] = useState(savedPassTheme);
  const [error, setError] = useState("");
  const readOnly = !!event.archivedAt;

  const update: Update = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const patch = changes(event.draft, draft);
  if (passTheme !== savedPassTheme) {
    const theme = PASS_THEMES.find((t) => t.id === passTheme);
    // Change the theme only; the rest of the ticket look (font, accent, note…) stays.
    const { themeId: _t, mode: _m, ...rest } = event.passStyle ?? {};
    const next = theme ? { ...rest, themeId: theme.id, mode: theme.mode } : rest;
    patch.passStyle = Object.keys(next).length ? next : null;
  }
  const dirty = Object.keys(patch).length > 0;

  const save = async () => {
    setError("");
    try {
      await updateEvent(patch);
      retry();
      onClose();
    } catch (cause) {
      setError(describeError(cause, "We couldn’t save your settings. Please try again."));
    }
  };

  return (
    <Modal title="Event settings" onClose={onClose}>
      {readOnly ? (
        <p className="mb-4 rounded-panel border border-border bg-surface p-3 text-sm text-muted-foreground">
          This event is archived, so its settings can’t be changed.
        </p>
      ) : null}
      <fieldset disabled={readOnly || isUpdating} className="min-w-0">
        <GuestSettings draft={draft} update={update} />

        <div className="mt-6 border-t border-border pt-5">
          <Select
            label="Guest pass look"
            hint="Used on guest passes and the door list. Match invitation follows your event theme."
            value={passTheme}
            onChange={(e) => setPassTheme(e.target.value)}
          >
            <option value="">Match invitation</option>
            {PASS_THEMES.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.name}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!dirty || readOnly || isUpdating} onClick={() => void save()}>
          {isUpdating ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </Modal>
  );
}
