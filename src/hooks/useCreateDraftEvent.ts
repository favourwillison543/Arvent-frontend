"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createEvent,
  publishEvent,
  readEventId,
} from "@/lib/api/events";
import { getMyPlan } from "@/lib/api/plans";
import { uploadEventImage } from "@/lib/api/uploads";
import { ApiError } from "@/lib/http/errors";
import type { EventDraft } from "@/components/create-event/draft";
import type { CreateEventInput, Event } from "@/lib/types/event";
import { eventKeys, usePublishEvent } from "@/hooks/useEvents";
import { planKeys } from "@/hooks/usePlan";

/**
 * The wizard's draft → `CreateEventInput` (PRD §4.1).
 *
 * The draft speaks the UI's words (`title`, `eventType`, `venue`, `address`);
 * the API speaks the contract's (`name`, `type`, `venueName`, `location`). This
 * function is the only translation, and it sends **nothing the DTO does not
 * have** — the whitelist rejects unknown keys with a 400.
 *
 * `startTime` becomes `programStartTime` as typed (`HH:mm`); the date stays a
 * calendar string, exactly as the contract wants it. `endTime` is sent as
 * `programEndTime` (spec §2.3); empty means no set end.
 */
export function toCreateEventInput(
  draft: EventDraft,
  imageUrl?: string,
): CreateEventInput {
  const venueName = draft.venue.trim();
  const address = draft.address.trim();
  const online = draft.format !== "in_person";
  // An online event has no venue; a blank one is simply not sent.
  const place =
    draft.format === "online" && !venueName
      ? {}
      : { venueName, location: address || venueName, city: draft.city.trim() || null };

  return {
    name: draft.title.trim(),
    type: draft.eventType,
    ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    date: draft.date,
    programStartTime: draft.startTime || "18:00",
    // Optional; earlier than the start means it ends after midnight.
    programEndTime: draft.endTime || null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    // `location` is the street address; when the host only gave a venue name,
    // that name is the location. City: null lets the API infer it.
    ...place,
    format: draft.format,
    ...(online
      ? {
          onlinePlatform: draft.onlinePlatform || null,
          onlineJoinUrl: draft.onlineJoinUrl.trim() || null,
          onlineJoinInstructions: draft.onlineJoinInstructions.trim() || null,
          onlineJoinPassword: draft.onlineJoinPassword.trim() || null,
          onlineAccessReleaseAt:
            draft.onlineShare === "now"
              ? (draft.onlineReleasedAt ?? new Date().toISOString())
              : null,
        }
      : {}),
    visibility: draft.visibility,
    rsvpAccess: draft.requireApproval ? "request" : "open",
    ...(draft.capacity ? { capacity: Number(draft.capacity) } : {}),
    maxAdditionalGuests: draft.plusOnes,
    showGuestCount: draft.showGuestList,
    eventColors: eventColors(draft),
    ...(draft.paidTickets ? { admissionMethod: "paid_tickets" as const } : {}),
    ...memorySettings(draft),
  };
}

/**
 * The invitation's visual configuration, stored verbatim in `eventColors`
 * (PRD §5). Keys the contract names are always sent; `background` and
 * `themeImage` only when the draft actually has them.
 */
function eventColors(draft: EventDraft): Record<string, string> {
  const colors: Record<string, string> = {
    themeId: draft.themeId,
    posterId: draft.posterId,
    fontId: draft.fontId,
    effectId: draft.effectId,
    rsvpStyleId: draft.rsvpStyleId,
    rsvpMode: draft.rsvpMode,
    rsvpGoing: draft.rsvpGoing,
    rsvpMaybe: draft.rsvpMaybe,
    rsvpNo: draft.rsvpNo,
  };

  if (draft.background) colors.background = draft.background;
  if (draft.themeImage) colors.themeImage = draft.themeImage;

  return colors;
}

/** Only the memory settings the host actually chose — omitted means "API default". */
function memorySettings(draft: EventDraft): Partial<CreateEventInput> {
  return {
    ...(draft.memoriesEnabled === undefined
      ? {}
      : { memoriesEnabled: draft.memoriesEnabled }),
    ...(draft.memoriesAccess === undefined
      ? {}
      : { memoriesAccess: draft.memoriesAccess }),
    // Photo and storage limits are never sent: the API sets them from the
    // event's photo allowance (the plan's + packs bought).
    ...(draft.memoriesPhotosPerGuest === undefined
      ? {}
      : { memoriesPhotosPerGuest: draft.memoriesPhotosPerGuest }),
  };
}

/**
 * The `imageUrl` the event takes, from whatever the draft holds.
 *
 * - An existing **http(s) URL** (editing an event) is already the right value.
 * - A browser **`data:` URL** is uploaded first and replaced by the returned URL.
 * - Anything else (no image) sends nothing at all.
 *
 * A missing poster is decoration; a data URL the API rejects is a 400.
 */
export async function resolveImageUrl(image: string) {
  if (/^https?:\/\//i.test(image)) return image;
  if (!image.startsWith("data:")) return undefined;

  const blob = await (await fetch(image)).blob();
  const file = new File([blob], "event-poster", {
    type: blob.type || "image/png",
  });
  const uploaded = await uploadEventImage(file);

  return uploaded.imageUrl || undefined;
}

/**
 * The published event, without trusting the publish body.
 *
 * `PATCH /events/{id}/publish` documents no response body, so it may answer the
 * updated event, a `{ message }`, or `204` (which axios hands back as `""`).
 * Only an object can be merged, an `{ event }` wrapper is unwrapped, and the id
 * from the create call always wins — it is the id the organiser is about to be
 * routed to.
 */
function withPublished(base: Event, body: unknown): Event {
  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;

  if (!record) return base;

  const wrapped = record.event;
  const patch =
    wrapped && typeof wrapped === "object"
      ? (wrapped as Partial<Event>)
      : (record as Partial<Event>);

  return { ...base, ...patch, id: base.id };
}

/** Until the plan has loaded: what Free includes. The API decides and enforces the real number. */
export const FREE_SEATS = 30;

export function useCreateDraftEvent() {
  const queryClient = useQueryClient();
  const { publishEvent: publish, isPublishing } = usePublishEvent();

  const createMutation = useMutation({
    mutationFn: async (draft: EventDraft) => {
      const imageUrl = await resolveImageUrl(draft.image);
      // The organiser's plan sets how many seats come with the event; more are
      // bought once it exists (§3.2).
      const included = await queryClient
        .fetchQuery({ queryKey: planKeys.me, queryFn: getMyPlan, staleTime: 30_000 })
        .then((plan) => plan.peoplePerNewEvent ?? FREE_SEATS)
        .catch(() => FREE_SEATS);
      const input = toCreateEventInput(draft, imageUrl);
      if (input.capacity && input.capacity > included) input.capacity = included;
      const created = await createEvent(input);
      const id = readEventId(created);

      if (!id) {
        throw new ApiError({
          message:
            "The API accepted the event but its answer carried no id, so there " +
            "is nothing to open. Check your events before trying again: if the " +
            "event is listed, it was created and only this answer was " +
            "unreadable.",
          status: 502,
          code: "NO_EVENT_ID",
        });
      }

      let published: unknown;

      // A paid event can't be published until it has tickets and a payout
      // account: it stays a draft and the organiser finishes on the Tickets tab.
      if (draft.paidTickets) {
        queryClient.setQueryData(eventKeys.detail(id), { ...created, id });
        return { ...created, id } as Event;
      }

      try {
        // Created as a draft, published as a second call (PRD §4.3).
        published = await publishEvent(id);
      } catch (cause) {
        console.error("[createAndPublish] Publish failed after create", cause);
      }

      const event = withPublished({ ...created, id }, published);
      queryClient.setQueryData(eventKeys.detail(id), event);
      return event;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });

  return {
    createAndPublish: createMutation.mutateAsync,
    publish,
    isCreating: createMutation.isPending,
    isPublishing,
  };
}

