/**
 * Backend route paths. Keep URL construction inside the API layer.
 *
 * Every path below is in the deployed API's own document (`GET /docs-yaml`) —
 * the v2.2 contract. A path that is not in that document does not exist — the
 * API answers 404 — so nothing may be invented here.
 *
 * Publishing is its own operation again (`PATCH /events/{id}/publish`), with
 * cancellation next to it (`PATCH /events/{id}/cancel`).
 */
export const endpoints = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    logout: "/auth/logout",
    refresh: "/auth/refresh",
    currentUser: "/auth/me",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
  },
  events: {
    list: "/events",
    detail: (id: string) => `/events/${id}`,
    /** Publish is a separate operation on a draft (PRD §4.3) — no body. */
    publish: (id: string) => `/events/${id}/publish`,
    /** Cancellation is the extension beside it; body `{ reason? }`. */
    cancel: (id: string) => `/events/${id}/cancel`,
    duplicate: (id: string) => `/events/${id}/duplicate`,
    notifications: (eventId: string) => `/events/${eventId}/notifications`,
    guests: (eventId: string) => `/events/${eventId}/guests`,
    guest: (eventId: string, guestId: string) => `/events/${eventId}/guests/${guestId}`,
    regenerateGuestToken: (eventId: string, guestId: string) => `/events/${eventId}/guests/${guestId}/regenerate-token`,
    updates: (eventId: string) => `/events/${eventId}/updates`,
    update: (eventId: string, updateId: string) => `/events/${eventId}/updates/${updateId}`,
    gateAccess: (eventId: string) => `/events/${eventId}/gate-access`,
    gateAccessItem: (eventId: string, accessId: string) => `/events/${eventId}/gate-access/${accessId}`,
    gateList: (eventId: string) => `/events/${eventId}/gate-list`,
    checkIn: (eventId: string, guestId: string) => `/events/${eventId}/guests/${guestId}/check-in`,
    walkIns: (eventId: string) => `/events/${eventId}/walk-ins`,
    reconfirmation: (eventId: string) => `/events/${eventId}/reconfirmation/start`,
    /** The per-guest reconfirmation list (confirmed / declined / waiting / notAsked). */
    reconfirmationRoster: (eventId: string) => `/events/${eventId}/reconfirmation`,
    attendance: (eventId: string) => `/events/${eventId}/attendance`,
    memories: (eventId: string) => `/events/${eventId}/memories`,
    memory: (eventId: string, photoId: string) => `/events/${eventId}/memories/${photoId}`,
    memorySettings: (eventId: string) => `/events/${eventId}/memories/settings`,
    /** The gallery's look: `PUT` needs Plus or Pro, `DELETE` goes back to the standard on any plan. */
    memoryStyle: (eventId: string) => `/events/${eventId}/memories/style`,
  },
  /** The organiser's in-app notifications (the bell). */
  inbox: {
    list: "/notifications",
    unreadCount: "/notifications/unread-count",
    item: (id: string) => `/notifications/${id}`,
    readAll: "/notifications/read-all",
  },
  /** The door. `POST` opens a session for the event; there is no token header. */
  gate: { session: "/gate/session" },
  moments: {
    /** `GET /moments` — the Moments I created while signed in. */
    list: "/moments",
    /** Anonymous creation is public: `POST /public/moments` (PRD §11.3). */
    create: "/public/moments",
    /** `DELETE /moments/{id}` — delete one I created. */
    item: (id: string) => `/moments/${id}`,
  },
  uploads: {
    eventImage: "/uploads/event-image",
    momentImage: "/uploads/moment-image",
  },
  public: {
    /** `POST` a waitlist sign-up (backend `src/modules/waitlist`). */
    waitlist: "/public/waitlist",
    events: "/public/events",
    /** Cities that currently have discoverable events (the Discover filter). */
    cities: "/public/events/cities",
    event: (slug: string) => `/public/events/${slug}`,
    /** This browser's saved RSVP for the event; always 200 (`guest: null` when none). */
    myRsvp: (slug: string) => `/public/events/${slug}/my-rsvp`,
    /** Who's coming (first names + party size), when the host shows the guest list. */
    guestList: (slug: string) => `/public/events/${slug}/guest-list`,
    /** "Access my guest pass" on a new device: pass reference → email code → session. */
    passRecoveryRequest: (slug: string) => `/public/events/${slug}/guest-access/pass/request-code`,
    passRecoveryVerify: (slug: string) => `/public/events/${slug}/guest-access/pass/verify`,
    /** "Have a ticket? Access as a guest": ticket or order reference → email code → session. */
    ticketAccessRequest: (slug: string) => `/public/events/${slug}/guest-access/ticket/request-code`,
    ticketAccessVerify: (slug: string) => `/public/events/${slug}/guest-access/ticket/verify`,
    eventUpdates: (slug: string) => `/public/events/${slug}/updates`,
    memories: (slug: string) => `/public/events/${slug}/memories`,
    rsvp: (slug: string) => `/public/events/${slug}/rsvp`,
    /** Email-code sign-in for a guest whose link they lost. */
    guestAccessRequestCode: (slug: string) =>
      `/public/events/${slug}/guest-access/request-code`,
    guestAccessVerify: (slug: string) => `/public/events/${slug}/guest-access/verify`,
    /** The guest session itself: `POST` to claim, `DELETE` to drop. */
    guestSession: "/public/guest/session",
    guest: "/public/guest",
    guestRsvp: "/public/guest/rsvp",
    reconfirm: "/public/guest/reconfirm",
    /** "I'm on my way" / "I'm running late" (never a check-in). */
    arrival: "/public/guest/arrival",
    /** One-click answers from the reconfirmation email (`/reconfirm#token=arc_…`). */
    reconfirmLinkPreview: "/public/reconfirmation/preview",
    reconfirmLinkRespond: "/public/reconfirmation/respond",
    guestNotifications: "/public/guest/notifications",
    notificationsUnsubscribe: "/public/notifications/unsubscribe",
    /** A pass link carries `#token=…`; this trades it for a guest session. */
    passSession: "/public/guest/pass/session",
    pass: "/public/guest/pass",
    moment: (slug: string) => `/public/moments/${slug}`,
  },
} as const;
