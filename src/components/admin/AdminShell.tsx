"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import {
  ArrowLeft,
  Banknote,
  ChartColumn,
  CreditCard,
  Gavel,
  LayoutDashboard,
  ListChecks,
  Menu,
  Package,
  ReceiptText,
  ScrollText,
  ShieldCheck,
  Undo2,
  Users,
  Webhook,
  X,
  type LucideIcon,
} from "lucide-react";

import type { AdminOverview } from "@/lib/api/admin";

import { tabHref, type Tab } from "./kit";

type Counts = Partial<Record<Tab, number>>;

const GROUPS: { title?: string; items: [Tab, string, LucideIcon][] }[] = [
  { items: [["overview", "Overview", LayoutDashboard]] },
  {
    title: "Money",
    items: [
      ["revenue", "Revenue", ChartColumn],
      ["payouts", "Payout reviews", Banknote],
      ["orders", "Orders", ReceiptText],
      ["payments", "Transactions", CreditCard],
      ["refunds", "Refunds", Undo2],
      ["disputes", "Chargebacks", Gavel],
      ["usage", "Usage purchases", Package],
    ],
  },
  {
    title: "People",
    items: [
      ["organizers", "Organisers", Users],
      ["waitlist", "Waitlist", ListChecks],
      ["admins", "Admins", ShieldCheck],
    ],
  },
  {
    title: "System",
    items: [
      ["webhooks", "Webhooks", Webhook],
      ["audit", "Audit log", ScrollText],
    ],
  },
];

/** Work waiting in each section, from the overview's own counts. */
function countsFrom(n: AdminOverview["needsAttention"]): Counts {
  return {
    payouts: n.payoutChangesToReview,
    orders: n.ordersInManualReview + n.ordersRefundPending,
    payments:
      n.duplicatePaymentsToRefund +
      n.paymentsPendingOverAnHour +
      (n.paidNotApplied ?? 0) +
      (n.paymentMismatches ?? 0),
    refunds: n.refundsPending + (n.refundsNeedAttention ?? 0),
    disputes: (n.disputesOpen ?? 0) + (n.disputesToReview ?? 0) + (n.entitlementsToDecide ?? 0),
    webhooks: n.failedWebhooks + n.unmatchedWebhooks,
  };
}

/**
 * The operations console's frame: a fixed sidebar on a computer, the same menu
 * in a drawer on a phone. Only rendered for a confirmed admin.
 */
export default function AdminShell({
  tab,
  me,
  overview,
  children,
}: {
  tab: Tab;
  me: { name: string; email: string };
  overview?: AdminOverview;
  children: ReactNode;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const counts = overview ? countsFrom(overview.needsAttention) : {};
  const close = () => drawer.current?.close();
  const menu = <SideMenu tab={tab} counts={counts} me={me} onNavigate={close} />;

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-surface lg:block">
        {menu}
      </aside>

      <dialog
        ref={drawer}
        aria-label="Operations menu"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-surface text-foreground backdrop:bg-black/50 lg:hidden"
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={close}
          className="absolute right-3 top-3.5 grid size-9 place-items-center rounded-field text-muted-foreground hover:bg-muted"
        >
          <X aria-hidden className="size-5" />
        </button>
        {menu}
      </dialog>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-rail flex h-16 items-center gap-3 border-b border-border bg-background px-4 sm:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => drawer.current?.showModal()}
            className="-ml-2 grid size-10 place-items-center rounded-field hover:bg-muted lg:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold">
            {GROUPS.flatMap((g) => g.items).find(([id]) => id === tab)?.[1]}
          </h1>
          {overview && <PaymentsMode mode={overview.paymentsMode} />}
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function PaymentsMode({ mode }: { mode: AdminOverview["paymentsMode"] }) {
  const text = { live: "Payments live", test: "Payments in test mode", disabled: "Payments off" };
  return (
    <span className="flex shrink-0 items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${mode === "live" ? "bg-green-600" : "bg-muted-foreground"}`}
      />
      {text[mode]}
    </span>
  );
}

function SideMenu({
  tab,
  counts,
  me,
  onNavigate,
}: {
  tab: Tab;
  counts: Counts;
  me: { name: string; email: string };
  onNavigate: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-5">
        {["arvent-mark.svg", "arvent-mark-white.svg"].map((file, i) => (
          <Image
            key={file}
            src={`/brand/${file}`}
            alt=""
            width={28}
            height={28}
            unoptimized
            className={`size-7 ${i ? "hidden dark:block" : "dark:hidden"}`}
          />
        ))}
        <p className="leading-tight">
          <span className="block font-display font-bold">Arvent</span>
          <span className="block text-xs text-muted-foreground">Admin</span>
        </p>
      </div>

      <nav aria-label="Operations" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {GROUPS.map((group) => (
          <div key={group.title ?? "top"}>
            {group.title && (
              <p className="mb-1 px-3 text-xs font-medium text-muted-foreground">{group.title}</p>
            )}
            <ul className="space-y-0.5">
              {group.items.map(([id, text, Icon]) => {
                const on = id === tab;
                const count = counts[id] ?? 0;
                return (
                  <li key={id}>
                    <Link
                      href={tabHref(id)}
                      scroll
                      aria-current={on ? "page" : undefined}
                      onClick={onNavigate}
                      className={`flex h-10 items-center gap-3 rounded-field px-3 text-sm transition-colors ${
                        on
                          ? "bg-foreground font-semibold text-background"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon aria-hidden className="size-4.5 shrink-0" strokeWidth={1.8} />
                      <span className="flex-1 truncate">{text}</span>
                      {count > 0 && (
                        <span
                          aria-label={`${count} to look at`}
                          className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-white tabular-nums"
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <div className="px-3 pb-2 pt-1">
          <p className="truncate text-sm font-semibold">{me.name}</p>
          <p className="truncate text-xs text-muted-foreground">{me.email}</p>
        </div>
        <Link
          href="/home"
          className="flex h-10 items-center gap-3 rounded-field px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft aria-hidden className="size-4.5 shrink-0" strokeWidth={1.8} />
          Back to organiser app
        </Link>
      </div>
    </div>
  );
}
