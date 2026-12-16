import { http } from "@/lib/http/client";
import { API_SAME_ORIGIN } from "@/lib/config/api";
import type { ArrivalStatus } from "@/lib/types/guest";

/**
 * The order cookie is `Path=/public/orders`: a browser only sends it to an
 * address under that path, so order calls are made there (`next.config.ts`
 * rewrites it to the API) instead of through the `/backend` proxy.
 */
const ORDER = { baseURL: API_SAME_ORIGIN };

/*
 * Monetisation (MVP v7): payouts, usage purchases and paid tickets.
 * Money is always integer kobo from the API (₦1 = 100). The browser never
 * prices anything: it shows what the API returns.
 */

/** "₦5,000" from kobo. Display only. */
export function naira(kobo: number): string {
  const value = kobo / 100;
  return `₦${value.toLocaleString("en-NG", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/* ---------------------------------------------------------------- payouts */

export type PayoutStatus =
  | "pending"
  | "active"
  | "change_pending_review"
  | "superseded"
  | "rejected";

export type PayoutAccount = {
  id: string;
  status: PayoutStatus;
  bankName: string;
  bankCode: string;
  accountNumberMasked: string;
  accountName: string;
  businessName: string;
  activatedAt: string | null;
  createdAt: string;
  reviewReasons: string[] | null;
  rejectionReason: string | null;
};

export type PayoutState = {
  active: PayoutAccount | null;
  pendingReview: PayoutAccount | null;
  history: PayoutAccount[];
  paymentsMode: "test" | "live" | "off" | string;
};

export type PayoutConsent = { type: string; version: string; text: string[] };

export type AccountResolution = {
  resolutionId: string;
  bankName: string;
  bankCode: string;
  accountNumberMasked: string;
  accountName: string;
  expiresAt: string;
  sameAsCurrentAccount: boolean;
  consent: PayoutConsent;
};

export type SubmitPayoutInput = {
  resolutionId: string;
  code: string;
  confirmAccountName: true;
  consentAccepted: true;
  consentVersion: string;
  businessName?: string;
  contactPhone?: string;
};

export const payouts = {
  banks: async () =>
    (await http.get<{ banks: { name: string; code: string }[] }>("/payouts/banks")).banks,
  consent: () => http.get<PayoutConsent>("/payouts/consent"),
  account: () => http.get<PayoutState>("/payouts/account"),
  resolve: (bankCode: string, accountNumber: string) =>
    http.post<AccountResolution>("/payouts/resolve-account", { bankCode, accountNumber }),
  sendCode: (resolutionId: string) =>
    http.post<{ sentTo: string; expiresAt: string }>("/payouts/verification-code", { resolutionId }),
  /** First account: `POST`; changing it: `PUT`. */
  submit: (input: SubmitPayoutInput, change: boolean) =>
    (change ? http.put : http.post)<{ account: PayoutAccount; heldForReview: boolean }>(
      "/payouts/account",
      input,
    ),
};

/* ------------------------------------------------------------------ usage */

export type UsagePurchase = {
  id: string;
  type: "additional_capacity" | "memories_photo_pack";
  status: "pending" | "fulfilled" | "cancelled";
  quantity: number;
  packCode: string | null;
  targetCapacity: number | null;
  unitPriceKobo: number;
  totalKobo: number;
  currency: string;
  createdAt: string;
  fulfilledAt: string | null;
};

export type CapacityQuote = {
  requestedCapacity: number;
  includedSeats: number;
  purchasedSeats: number;
  authorisedCapacity: number;
  additionalSeats: number;
  unitPriceKobo: number;
  totalKobo: number;
  currency: string;
};

/** `capacity` is the event's new TOTAL; `additionalSeats` is what is being paid for. */
export type SeatOption = { capacity: number; additionalSeats: number; totalKobo: number };

export type EventUsage = {
  capacity: {
    configured: number;
    includedSeats: number;
    purchasedSeats: number;
    authorisedCapacity: number;
    confirmedSeats: number;
    committedSeats: number;
    ticketAllocation: number;
    remaining: number;
    seatPriceKobo: number;
    /** The quick choices (50, 100) this event doesn’t have yet, priced by the API. */
    options?: SeatOption[];
  };
  memories: {
    includedPhotos: number;
    purchasedPhotos: number;
    allowance: number;
    used: number;
    remaining: number;
    packs: { code: string; photos: number; priceKobo: number }[];
  };
  purchases: UsagePurchase[];
  currency: string;
  paymentsAvailable: boolean;
};

type Checkout = { authorizationUrl: string; paymentReference: string };

export const usage = {
  overview: (eventId: string) => http.get<EventUsage>(`/events/${eventId}/usage`),
  quote: (eventId: string, capacity: number) =>
    http.get<{ quote: CapacityQuote }>(`/events/${eventId}/capacity-quote?capacity=${capacity}`),
  buyCapacity: (eventId: string, targetCapacity: number) =>
    http.post<{ purchase: UsagePurchase; quote: CapacityQuote } & Checkout>(
      `/events/${eventId}/capacity-purchases`,
      { targetCapacity },
    ),
  buyMemories: (eventId: string, packCode: string) =>
    http.post<{ purchase: UsagePurchase } & Checkout>(`/events/${eventId}/memories-purchases`, {
      packCode,
    }),
  list: (eventId: string) =>
    http.get<{ items: UsagePurchase[] }>(`/events/${eventId}/usage-purchases`),
  /** After Paystack: re-verifies a pending payment. Poll until `fulfilled`. */
  purchase: (eventId: string, purchaseId: string) =>
    http.get<{ purchase: UsagePurchase }>(`/events/${eventId}/usage-purchases/${purchaseId}`),
};

/* -------------------------------------------------------------- ticketing */

export type SaleState = "on_sale" | "not_started" | "ended" | "sold_out" | "inactive";

export type TicketType = {
  id: string;
  name: string;
  description: string | null;
  priceKobo: number;
  currency: string;
  quantityTotal: number;
  quantitySold: number;
  quantityReserved: number;
  quantityAvailable: number;
  salesStartAt: string | null;
  salesEndAt: string | null;
  maxPerOrder: number;
  isActive: boolean;
  archivedAt: string | null;
  sortOrder: number;
  saleState: SaleState;
};

export type TicketTypeInput = {
  name: string;
  description?: string | null;
  priceKobo: number;
  quantityTotal: number;
  salesStartAt?: string | null;
  salesEndAt?: string | null;
  maxPerOrder?: number;
  isActive?: boolean;
};

export type PublicTicketType = {
  id: string;
  name: string;
  description: string | null;
  priceKobo: number;
  currency: string;
  saleState: SaleState;
  maxSelectable: number;
  salesStartAt: string | null;
  salesEndAt: string | null;
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "expired"
  | "cancelled"
  | "manual_review"
  | "refund_pending"
  | "refunded";

export type TicketOrder = {
  reference: string;
  status: OrderStatus;
  purchaser: { name: string; email: string; phone: string | null };
  items: {
    ticketTypeId: string;
    ticketType: string;
    quantity: number;
    unitPriceKobo: number;
    lineTotalKobo: number;
  }[];
  holders: { index: number; name: string; ticketType: string | null }[];
  subtotalKobo: number;
  /** Once per order, on top of the tickets (v8 §2.3). 0 when none applies. */
  buyerChargeKobo: number;
  buyerChargeLabel: string | null;
  /** What the buyer pays: subtotal + buyer charge. */
  totalKobo: number;
  currency: string;
  expiresAt: string | null;
  paidAt: string | null;
  paymentStatus: string | null;
  tickets: {
    reference: string;
    holderName: string;
    ticketType: string | null;
    /** `disputed`: blocked while the buyer's bank disputes the payment. */
    status: "active" | "refund_pending" | "disputed" | "refunded" | "cancelled";
    checkedIn: boolean;
    /** "On my way" / "running late"; `null` when not said. */
    arrivalStatus?: ArrivalStatus | null;
  }[];
  event: {
    slug: string;
    name: string;
    status: string;
    format: "in_person" | "online" | "hybrid";
    when: string | null;
    startAt: string | null;
    endAt: string | null;
    timezone: string;
    venueName: string | null;
    location: string | null;
    onlinePlatform: string | null;
    onlineAccessReleased: boolean;
  };
};

export type CreateOrderInput = {
  purchaserName: string;
  purchaserEmail: string;
  purchaserPhone?: string | null;
  items: { ticketTypeId: string; holders: { name: string }[] }[];
};

export type SalesSummary = {
  currency: string;
  grossSalesKobo: number;
  refundedKobo: number;
  refundsCount: number;
  estimatedProceedsKobo: number;
  confirmedProceedsKobo: number;
  paymentsWithConfirmedSplit: number;
  paymentsVerified: number;
  orders: {
    paid: number;
    pending: number;
    expired: number;
    manualReview: number;
    refundPending: number;
    refunded: number;
  };
  ticketTypes: {
    id: string;
    name: string;
    priceKobo: number;
    sold: number;
    reserved: number;
    total: number;
    isActive: boolean;
  }[];
  settlementNote: string;
  eventStatus: string;
};

export type OrderRow = {
  id: string;
  reference: string;
  status: OrderStatus;
  purchaserName: string;
  purchaserEmail: string;
  tickets: number;
  subtotalKobo: number;
  totalKobo: number;
  createdAt: string;
  paidAt: string | null;
  manualReviewReason: string | null;
};

export const ticketing = {
  setAdmission: (eventId: string, admissionMethod: "free_rsvp" | "paid_tickets") =>
    http.patch<{ admissionMethod: string }>(`/events/${eventId}/admission-method`, {
      admissionMethod,
    }),
  types: (eventId: string) =>
    http.get<{
      ticketTypes: TicketType[];
      capacity: number | null;
      ticketAllocation: number;
      seatsUnallocated: number | null;
    }>(`/events/${eventId}/ticket-types`),
  createType: (eventId: string, input: TicketTypeInput) =>
    http.post<{ ticketType: TicketType }>(`/events/${eventId}/ticket-types`, input),
  updateType: (eventId: string, typeId: string, input: Partial<TicketTypeInput>) =>
    http.patch<{ ticketType: TicketType }>(`/events/${eventId}/ticket-types/${typeId}`, input),
  /** Deletes an unsold type; a type with sales is archived instead. */
  removeType: (eventId: string, typeId: string) =>
    http.delete<{ archived: boolean }>(`/events/${eventId}/ticket-types/${typeId}`),
  sales: (eventId: string) => http.get<SalesSummary>(`/events/${eventId}/sales`),
  orders: (eventId: string, params: { status?: OrderStatus; q?: string; cursor?: string } = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v) as [string, string][],
    ).toString();
    return http.get<{ items: OrderRow[]; nextCursor: string | null }>(
      `/events/${eventId}/orders${query ? `?${query}` : ""}`,
    );
  },
  resendTickets: (eventId: string, orderId: string) =>
    http.post<{ resent: boolean; resendsLeft: number }>(
      `/events/${eventId}/orders/${orderId}/resend-tickets`,
    ),
};

/** Buying tickets: no account. The order cookie is httpOnly and set by the API. */
export const checkout = {
  types: (slug: string) =>
    http.get<{ ticketTypes: PublicTicketType[] }>(`/public/events/${slug}/ticket-types`),
  /** `key`: one per intent (`createIntent`), so a retry never makes a second order. */
  createOrder: (slug: string, input: CreateOrderInput, key: string) =>
    http.post<{ order: TicketOrder }>(`/public/events/${slug}/orders`, input, {
      headers: { "Idempotency-Key": key },
    }),
  pay: (orderRef: string) =>
    http.post<{ authorizationUrl: string; paymentReference: string; expiresAt: string }>(
      `/public/orders/${orderRef}/payments`,
      undefined,
      ORDER,
    ),
  /** Emailed links carry `#token=…`: trade it for the order cookie. */
  session: (orderRef: string, token: string) =>
    http.post<{ order: TicketOrder }>(`/public/orders/${orderRef}/session`, { token }, ORDER),
  order: (orderRef: string) => http.get<{ order: TicketOrder }>(`/public/orders/${orderRef}`, ORDER),
  /** After Paystack: re-verifies the payment. Poll until paid / expired. */
  status: (orderRef: string) =>
    http.get<{ order: TicketOrder }>(`/public/orders/${orderRef}/status`, ORDER),
  /** "On my way" / "running late" for one ticket; `null` clears it. Never a check-in. */
  arrival: (orderRef: string, ticketReference: string, status: ArrivalStatus | null) =>
    http.put<{ order: TicketOrder }>(
      `/public/orders/${orderRef}/tickets/${ticketReference}/arrival`,
      { status },
      ORDER,
    ),
  /** Always 202, whether or not the email bought anything. */
  recover: (email: string) =>
    http.post<{ message: string }>("/public/tickets/recover", { email }),
};

/* ------------------------------------------------------ email verification */

/** Verifying the account email is required before payouts and paid events. */
export const emailVerification = {
  request: () => http.post<unknown>("/auth/email-verification/request"),
  confirm: (code: string) =>
    http.post<{ user: import("@/lib/types/auth").User }>("/auth/email-verification/confirm", { code }),
};

/* ── Online joining details (spec §2.4) ─────────────────────────────────── */

export type OnlineAccess = {
  platform: string | null;
  joinUrl: string;
  instructions: string | null;
  password: string | null;
};

/**
 * Private joining links for online and hybrid events: only for a going guest
 * or a ticket holder, and only once the host shared them. "Join" also records
 * online attendance (separate from door check-in). Same-origin for the cookies.
 */
export const onlineAccess = {
  guest: (slug: string) =>
    http.get<{ online: OnlineAccess }>("/public/guest/online-access", {
      ...ORDER,
      headers: { "X-Event-Slug": slug },
    }),
  guestJoin: (slug: string) =>
    http.post<{ online: OnlineAccess }>("/public/guest/online-access/join", undefined, {
      ...ORDER,
      headers: { "X-Event-Slug": slug },
    }),
  order: (orderRef: string) =>
    http.get<{ online: OnlineAccess }>(`/public/orders/${orderRef}/online-access`, ORDER),
  orderJoin: (orderRef: string, ticketReference?: string) =>
    http.post<{ online: OnlineAccess }>(
      `/public/orders/${orderRef}/online-access/join`,
      ticketReference ? { ticketReference } : {},
      ORDER,
    ),
};

/** `GET /events/:id/attendance`: door check-ins and online joins, counted apart (§2.5). */
export type Attendance = {
  format: "in_person" | "online" | "hybrid";
  totalGuestRecords: number;
  rsvpSubmissions: number;
  expectedAttendees: number;
  confirmed: { guests: number; seats: number };
  reconfirmation: { asked: number; confirmed: number; changed: number; not_asked: number };
  walkIns: { guests: number; seats: number };
  pageViews?: {
    total: number;
    uniqueVisitors: number;
    daily: { day: string; views: number; visitors: number }[];
  };
  checkedIn: { guests: number; seats: number; pendingSeats: number };
  online: { joined: number } | null;
  tickets: {
    active: number;
    refundPending: number;
    disputed?: number;
    refunded: number;
    cancelled: number;
    checkedIn: number;
  } | null;
};

export const attendance = (eventId: string) => http.get<Attendance>(`/events/${eventId}/attendance`);
