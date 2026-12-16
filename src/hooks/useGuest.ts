"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  claimGuestSession,
  claimGuestPass,
  getGuest,
  getGuestPass,
  getMyRsvp,
  getPublicEvent,
  passSession,
  reconfirmGuest,
  setArrival,
  submitRsvp,
  updateGuestRsvp,
} from "@/lib/api/public";
import type { GuestPassAnswer, GuestSession } from "@/lib/api/public";
import type {
  ArrivalStatus,
  Guest,
  RsvpResponse,
  SubmitRsvpInput,
  UpdateRsvpInput,
} from "@/lib/types/guest";
import { rememberGuestSlug, rememberedGuestSlug } from "@/lib/utils/guestSlug";
import { loadError } from "@/lib/http/queryState";

export type { GuestSession };

/** A pass link carries an `agp_…` token; everything else is a guest access code. */
function isPassToken(token: string) {
  return token.startsWith("agp_");
}

/** The event a pass claim already named, if it named one. */
function claimedSlug(answer: unknown): string | undefined {
  if (!answer || typeof answer !== "object") return undefined;

  const pass = (answer as { pass?: { event?: { slug?: string } } }).pass;

  return pass?.event?.slug;
}

/**
 * The guest behind the link.
 *
 * Guest identity is an httpOnly cookie in the v2.2 contract, so the code in the
 * URL is **exchanged once** (`POST /public/guest/session`, or
 * `/public/guest/pass/session` for an `agp_…` pass) and never sent again; the
 * reads after it ride the cookie, with `X-Event-Slug` picking the event.
 *
 * That header is not optional. The cookie is named after the event
 * (`arvent_g_<slug>`), so a read that does not name an event cannot tell which
 * cookie it is being asked about, and the API answers `401 INVALID_TOKEN` even
 * when the cookie is present — verified against the live API: same cookie, 401
 * without the header, 200 with it. The slug is therefore resolved from the
 * address (`?e=`), from the claim's own answer, or from the event this device
 * last replied to (`lib/utils/guestSlug.ts`).
 *
 * `options.pass` asks for the pass read even when the token is an ordinary guest
 * token: `/pass/<token>` is the guest's own page, and the pass endpoint is the
 * one that answers it without the guest having to name the event. Both reads
 * fall back to `GET /public/guest` so an older deployment still opens the pass.
 */
export function useGuest(
  guestToken?: string,
  slug?: string,
  options: { pass?: boolean } = {},
) {
  const queryClient = useQueryClient();
  const claimByPass = !!guestToken && isPassToken(guestToken);
  const pass = options.pass ?? claimByPass;

  const claim = useMutation<GuestPassAnswer | { guest?: Guest }, unknown, string>({
    mutationFn: (token: string) =>
      isPassToken(token) ? claimGuestPass(token) : claimGuestSession(token),
  });

  const { mutate: claimToken } = claim;

  useEffect(() => {
    if (guestToken) claimToken(guestToken);
  }, [guestToken, claimToken]);

  // The address first, then what the claim itself answered, then the event this
  // device last replied to. A guest who opens `/pass#token=…` from an email has
  // only the third.
  const eventSlug = slug || claimedSlug(claim.data) || rememberedGuestSlug();

  // A claim can name the event the address did not (`{ pass: { event } }`); keep
  // it for the pass the guest opens next, which carries no event of its own.
  useEffect(() => {
    if (eventSlug) rememberGuestSlug(eventSlug);
  }, [eventSlug]);

  const queryKey = ["guest", guestToken ?? "cookie", eventSlug ?? ""] as const;

  /**
   * What the claim already answered.
   *
   * `POST /public/guest/pass/session` returns the whole pass and its event
   * (`{ pass: { guest, event, reference }, passUrl }`), so reading it back is a
   * second question with the same answer — and the read is the part that can
   * fail. `POST /public/guest/session` returns the guest alone, so it still needs
   * the event from the address to become a session.
   */
  const claimedSession = async (): Promise<GuestSession | null> => {
    const answer = claim.data as GuestPassAnswer | { guest?: Guest } | undefined;

    if (!answer) return null;

    if ("pass" in answer && answer.pass) return passSession(answer);

    const guest = (answer as { guest?: Guest }).guest;

    if (!guest || !eventSlug) return null;

    try {
      return {
        guest,
        event: await getPublicEvent(eventSlug),
        reference: guest.passReference,
      };
    } catch {
      return null;
    }
  };

  const guestQuery = useQuery<GuestSession>({
    queryKey,
    queryFn: async () => {
      if (!pass) return getGuest(eventSlug);

      // `/pass/<token>` reads the pass; a deployment that has not shipped that
      // route still answers the guest, so the pass page is never a dead end.
      try {
        return passSession(await getGuestPass(eventSlug));
      } catch (passError) {
        try {
          return await getGuest(eventSlug);
        } catch {
          // Both reads refused. The claim's own answer is still the guest's
          // record, so the pass opens instead of blaming the link.
          const claimed = await claimedSession();
          if (claimed) return claimed;

          throw passError;
        }
      }
    },
    enabled: !!guestToken && claim.isSuccess,
  });

  /**
   * The guest cookie on its own: a guest who replied from the shared link has no
   * `?g=` token, so this is the only read that knows their answer. It runs on
   * every load, which is what makes "You're going" (and the party size) survive a
   * reload or a new tab. Always 200: `guest` is null on a device with no session.
   */
  const myRsvpKey = ["my-rsvp", slug ?? ""] as const;
  const myRsvpQuery = useQuery({
    queryKey: myRsvpKey,
    queryFn: () => getMyRsvp(slug!),
    enabled: !guestToken && !!slug && !options.pass,
  });

  /** A session changed (reply, edit, recovery): read both sources again. */
  const refresh = (guest?: Guest) => {
    if (guest && slug) queryClient.setQueryData(myRsvpKey, { signedIn: true, guest });
    void queryClient.invalidateQueries({ queryKey: myRsvpKey });
    void queryClient.invalidateQueries({ queryKey });
    // An album for guests only opens as soon as this device is known.
    if (slug) void queryClient.invalidateQueries({ queryKey: ["public-memories", slug] });
    // The remaining-seats count on the invitation changes with every reply.
    if (slug) void queryClient.invalidateQueries({ queryKey: ["public-event", slug] });
    if (slug) void queryClient.invalidateQueries({ queryKey: ["public-guest-list", slug] });
  };

  const rsvpMutation = useMutation({
    mutationFn: ({
      slug: rsvpSlug,
      data,
    }: {
      slug: string;
      data: SubmitRsvpInput;
    }) => submitRsvp(rsvpSlug, data),

    onSuccess: (response: RsvpResponse) => {
      queryClient.setQueryData(queryKey, (current: unknown) => {
        if (!current || typeof current !== "object") return current;

        return { ...(current as object), guest: response.guest };
      });
      refresh(response.guest);
    },
  });

  // Rides the guest cookie (with the event named), whether it came from a `?g=`
  // claim, a first RSVP on this device, or a recovered session.
  const updateRsvpMutation = useMutation({
    mutationFn: (data: UpdateRsvpInput) => updateGuestRsvp(data, eventSlug),
    onSuccess: (guest) => refresh(guest),
  });

  /** `true` = "Yes, I'll be there"; `false` = "I can no longer attend". */
  const reconfirmMutation = useMutation({
    mutationFn: (attending: boolean) => reconfirmGuest(attending, eventSlug),
    onSuccess: (guest) => refresh(guest),
  });

  const arrivalMutation = useMutation({
    mutationFn: (status: ArrivalStatus | null) => {
      if (!eventSlug) throw new Error("The event is unknown");

      return setArrival(status, eventSlug);
    },
    onSuccess: (guest) => refresh(guest),
  });

  const guest = guestQuery.data?.guest ?? myRsvpQuery.data?.guest ?? undefined;

  return {
    guest,
    /** True when this device holds a guest session for the event (cookie or `?g=`). */
    hasSession: !!guest,
    event: guestQuery.data?.event,
    /** The code the pass prints (`MHAM-NX81`), when the API sent one. */
    reference: guestQuery.data?.reference,

    isLoading: claim.isPending || guestQuery.isLoading || myRsvpQuery.isLoading,
    error: claim.error ?? loadError(guestQuery),

    submitRsvp: rsvpMutation.mutateAsync,
    updateRsvp: updateRsvpMutation.mutateAsync,
    reconfirm: reconfirmMutation.mutateAsync,
    setArrival: arrivalMutation.mutateAsync,
    /** After "Access my guest pass" verified this device: show the restored guest. */
    onRecovered: (recovered: Guest) => refresh(recovered),

    isSubmittingRsvp: rsvpMutation.isPending,
    isUpdatingRsvp: updateRsvpMutation.isPending,
    isReconfirming: reconfirmMutation.isPending,
    isSettingArrival: arrivalMutation.isPending,
  };
}
