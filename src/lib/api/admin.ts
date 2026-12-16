import { http } from "@/lib/http/client";

/*
 * Operations (spec §16): the /admin API. The API checks on every request that
 * the account has the admin role, a verified email and a fresh emailed code;
 * everyone else gets a 404, so the frontend never has to know who is an admin.
 */

export type Page<T> = { items: T[]; nextCursor: string | null };
export type ListQuery = { status?: string; q?: string; eventId?: string; action?: string; cursor?: string };

/** Rows on one page of an admin table. */
const PAGE_SIZE = 25;

export type AdminOverview = {
  paymentsMode: "test" | "live" | "disabled";
  /** The console's secret path segment (/ops/<key>); `null` until the API sets one. */
  consoleKey: string | null;
  needsAttention: {
    failedWebhooks: number;
    unmatchedWebhooks: number;
    ordersInManualReview: number;
    ordersRefundPending: number;
    refundsPending: number;
    payoutChangesToReview: number;
    duplicatePaymentsToRefund: number;
    paymentsPendingOverAnHour: number;
    /** Optional: older API versions don't send these. */
    refundsNeedAttention?: number;
    disputesOpen?: number;
    /** Open, and the deadline is within 6 hours, has passed, or is unknown. */
    disputesUrgent?: number;
    disputesToReview?: number;
    entitlementsToDecide?: number;
    /** Paid, but what was bought could not be given. Needs a person. */
    paidNotApplied?: number;
    /** Paystack's amount differs from what Arvent asked for. */
    paymentMismatches?: number;
  };
  /** Product funnel, last 30 days (§15.2). Counts only. */
  funnel?: {
    registrations: number;
    emailVerified: number;
    eventsCreated: number;
    eventsPublished: number;
    rsvps: number;
    reconfirmed: number;
    checkIns: number;
    memoriesUploads: number;
    ordersCreated: number;
    ordersPaid: number;
    ordersAbandoned: number;
    usagePurchases: number;
  };
};

export type FinancePeriod = "today" | "week" | "month" | "quarter" | "year" | "all" | "custom";

type FinanceFigures = {
  payments: number;
  /** Everything customers paid. All of it goes through Paystack. */
  processedKobo: number;
  /** Ticket money Paystack pays straight to organisers' banks. */
  organizersKobo: number;
  /** Arvent's part, before Paystack's fees and without duplicate payments. */
  revenueKobo: number;
  paystackFeesKobo: number;
  netRevenueKobo: number;
  feesMissing: number;
  duplicates: { payments: number; amountKobo: number };
  refunds: { count: number; amountKobo: number };
  chargebacks: { count: number; amountKobo: number };
};

/** `GET /admin/finance`: confirmed payments by the Lagos day they were paid. */
export type Finance = {
  mode: "test" | "live" | "disabled";
  period: FinancePeriod;
  from: string | null;
  /** Exclusive. */
  to: string;
  comparedWith: { from: string; to: string } | null;
  bucket: "hour" | "day" | "week" | "month";
  totals: FinanceFigures;
  previous: FinanceFigures | null;
  sources: {
    source: "tickets" | "seats" | "photos" | "plans";
    payments: number;
    processedKobo: number;
    organizersKobo: number;
    revenueKobo: number;
  }[];
  /** `at`: Lagos wall clock, "2026-12-13T14". Every step is there, also when empty. */
  series: { at: string; payments: number; processedKobo: number; revenueKobo: number }[];
  unclassifiedPayments: number;
  generatedAt: string;
};

export type AdminOrganizer = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  suspended: boolean;
  events: number;
  createdAt: string;
};

export type AdminPayoutAccount = {
  id: string;
  status: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  businessName: string | null;
  activatedAt: string | null;
  createdAt: string;
  reviewReasons: string[] | null;
  rejectionReason: string | null;
};

export type AdminOrganizerDetail = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  emailVerified: boolean;
  suspendedAt: string | null;
  suspensionReason: string | null;
  createdAt: string;
  events: {
    id: string;
    name: string;
    slug: string;
    status: string;
    admissionMethod: string;
    adminHoldAt: string | null;
    archivedAt: string | null;
    startAt: string | null;
  }[];
  payoutAccounts: AdminPayoutAccount[];
  sales: { orders: number; grossKobo: number; commissionKobo: number };
};

export type PayoutReview = AdminPayoutAccount & {
  organizer: { id: string; name: string; email: string };
  createdIp: string | null;
  currentAccount: AdminPayoutAccount | null;
};

export type AdminOrder = {
  id: string;
  reference: string;
  status: string;
  event: { id: string; name: string; slug: string };
  purchaserName: string;
  purchaserEmail: string;
  totalKobo: number;
  commissionKobo: number;
  manualReviewReason: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type AdminPayment = {
  id: string;
  reference: string;
  purpose: string;
  status: string;
  eventId: string | null;
  orderId: string | null;
  usagePurchaseId: string | null;
  amountKobo: number;
  commissionKobo: number | null;
  buyerChargeKobo: number | null;
  feeKobo: number | null;
  /** "account" = Arvent's main account paid Paystack's fee (v8). */
  feeBearer: string | null;
  organizerProceedsKobo: number | null;
  /** commission + buyer charge − Paystack fee, once verified. */
  arventNetKobo: number | null;
  channel: string | null;
  gatewayResponse: string | null;
  paidAt: string | null;
  createdAt: string;
  refunds: { id: string; status: string; amountKobo: number; createdAt: string }[];
};

export type AdminRefund = {
  id: string;
  status: string;
  amountKobo: number;
  reason: string;
  providerReference: string | null;
  initiatedBy: string | null;
  createdAt: string;
  completedAt: string | null;
  payment: { reference: string; eventId: string | null; purpose: string; amountKobo: number };
};

/** A chargeback. `needs_review` = Paystack closed it without clearly saying who won. */
export type AdminDispute = {
  id: string;
  providerDisputeId: string;
  status: "open" | "needs_review" | "won" | "lost";
  providerStatus: string | null;
  providerResolution: string | null;
  amountKobo: number;
  dueAt: string | null;
  urgent: boolean;
  reminderCount: number;
  resolvedAt: string | null;
  note: string | null;
  /** Lost seat, photo and plan payments only. */
  entitlement: "undecided" | "kept" | "withdrawn" | null;
  createdAt: string;
  payment: {
    reference: string;
    purpose: string;
    amountKobo: number;
    event: { id: string; name: string } | null;
    order: { id: string; reference: string } | null;
    usagePurchase: { type: "additional_capacity" | "memories_photo_pack"; quantity: number } | null;
    subscriptionPurchase: { plan: string } | null;
  };
};

export type AdminWebhook = {
  id: string;
  eventType: string;
  reference: string | null;
  status: string;
  attempts: number;
  lastError: string | null;
  receivedAt: string;
  processedAt: string | null;
};

export type AdminUsagePurchase = {
  id: string;
  eventId: string;
  type: string;
  quantity: number;
  totalKobo: number;
  status: string;
  createdAt: string;
  fulfilledAt: string | null;
};

export type AdminAudit = {
  id: string;
  action: string;
  actorId: string | null;
  actorType: string | null;
  eventId: string | null;
  correlationId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

const list = <T>(path: string) => (query: ListQuery = {}) =>
  http.get<Page<T>>(`/admin/${path}`, {
    params: { ...Object.fromEntries(Object.entries(query).filter(([, v]) => v)), limit: PAGE_SIZE },
  });

/** The signed-in admin, and whether this session passed the emailed code. */
export type AdminMe = {
  email: string;
  name: string;
  stepUpVerified: boolean;
  stepUpExpiresAt: string | null;
  consoleKey: string | null;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  suspendedAt: string | null;
  createdAt: string;
  /** Arvent's owner: nobody can remove or suspend this account. */
  isOwner: boolean;
};

/** A new admin waiting for the code sent to Arvent's approval address. */
export type AdminRequest = { requestId: string; name: string; email: string; expiresAt: string };

export type WaitlistRole = "host" | "planner" | "guest";

export type WaitlistPerson = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string;
  city: string;
  role: WaitlistRole;
  wantsBeta: boolean;
  wantsInterview: boolean;
  createdAt: string;
};

export type WaitlistQuestion = {
  id: string;
  type: string;
  label: string;
  responses: number;
  options?: { value: string; label: string; count: number }[];
  average?: number | null;
  byCurrency?: Record<string, { responses: number; median: number | null }>;
};

export type WaitlistSummary = {
  total: number;
  wantsBeta: number;
  wantsInterview: number;
  referred: number;
  questions: WaitlistQuestion[];
};

export type WaitlistQuery = { role?: WaitlistRole; q?: string; cursor?: string };

export const admin = {
  me: () => http.get<AdminMe>("/admin/access/me"),
  startStepUp: () => http.post<{ sent: boolean; expiresAt: string }>("/admin/access/step-up"),
  verifyStepUp: (code: string) =>
    http.post<{ stepUpVerified: boolean; stepUpExpiresAt: string }>("/admin/access/step-up/verify", { code }),
  admins: () => http.get<{ items: AdminUser[]; waiting: AdminRequest[] }>("/admin/access/admins"),
  /** Step 1: emails a one-time code to Arvent's approval address. Nobody is an admin yet. */
  requestAdmin: (email: string, reason: string) =>
    http.post<{ requestId: string; expiresAt: string }>("/admin/access/admins", { email, reason }),
  /** Step 2: the code from the approver. */
  confirmAdmin: (requestId: string, code: string) =>
    http.post(`/admin/access/admins/requests/${requestId}/confirm`, { code }),
  revokeAdmin: (id: string, reason: string) => http.post(`/admin/access/admins/${id}/revoke`, { reason }),

  overview: () => http.get<AdminOverview>("/admin/overview"),
  finance: (query: { period: FinancePeriod; from?: string; to?: string }) =>
    http.get<Finance>("/admin/finance", { params: query }),

  organizers: list<AdminOrganizer>("organizers"),
  organizer: (id: string) => http.get<AdminOrganizerDetail>(`/admin/organizers/${id}`),
  suspend: (id: string, reason: string) => http.post(`/admin/organizers/${id}/suspend`, { reason }),
  reinstate: (id: string, note: string) => http.post(`/admin/organizers/${id}/reinstate`, { note: note || null }),

  payoutReviews: () => http.get<{ items: PayoutReview[] }>("/admin/payout-reviews"),
  approvePayout: (id: string, note: string) =>
    http.post(`/admin/payout-accounts/${id}/approve`, { note: note || null }),
  rejectPayout: (id: string, reason: string) => http.post(`/admin/payout-accounts/${id}/reject`, { reason }),

  /** hold | release-hold | unpublish | cancel | archive */
  eventAction: (id: string, action: EventAction, reason: string) =>
    http.post(
      `/admin/events/${id}/${action}`,
      action === "release-hold" ? {} : action === "archive" ? { note: reason || null } : { reason },
    ),

  orders: list<AdminOrder>("orders"),
  payments: list<AdminPayment>("payments"),
  reverify: (id: string) => http.post<{ result: unknown }>(`/admin/payments/${id}/reverify`),
  recordRefund: (
    paymentId: string,
    body: { amountKobo: number; reason: string; providerReference?: string | null; completed?: boolean },
  ) => http.post(`/admin/payments/${paymentId}/refunds`, body),

  refunds: list<AdminRefund>("refunds"),
  completeRefund: (id: string, providerReference: string) =>
    http.post(`/admin/refunds/${id}/complete`, { providerReference: providerReference || null }),
  failRefund: (id: string, note: string) => http.post(`/admin/refunds/${id}/fail`, { note: note || null }),
  cancelRefund: (id: string, note: string) => http.post(`/admin/refunds/${id}/cancel`, { note: note || null }),

  disputes: list<AdminDispute>("disputes"),
  /** Reads Paystack again. Never answers the chargeback. */
  refreshDispute: (id: string) => http.post<{ dispute: AdminDispute }>(`/admin/disputes/${id}/refresh`),
  decideDispute: (id: string, outcome: "won" | "lost", note: string) =>
    http.post(`/admin/disputes/${id}/outcome`, { outcome, note }),
  decideEntitlement: (id: string, withdraw: boolean, note: string) =>
    http.post(`/admin/disputes/${id}/entitlement`, { withdraw, note }),

  webhooks: list<AdminWebhook>("webhooks"),
  retryWebhook: (id: string) => http.post<{ result: unknown }>(`/admin/webhooks/${id}/retry`),

  usagePurchases: list<AdminUsagePurchase>("usage-purchases"),
  audit: list<AdminAudit>("audit"),

  waitlistSummary: (role?: WaitlistRole) =>
    http.get<WaitlistSummary>("/admin/waitlist/summary", { params: role ? { role } : {} }),
  waitlistEntries: (query: WaitlistQuery) =>
    http.get<Page<WaitlistPerson>>("/admin/waitlist/entries", {
      params: { ...Object.fromEntries(Object.entries(query).filter(([, v]) => v)), limit: PAGE_SIZE },
    }),
  exportWaitlist: () => http.post<string>("/admin/waitlist/export"),
};

export type EventAction = "hold" | "release-hold" | "unpublish" | "cancel" | "archive";
