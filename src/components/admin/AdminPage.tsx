"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import NoticeScreen from "@/components/ui/NoticeScreen";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { admin } from "@/lib/api/admin";
import { ApiError } from "@/lib/http/errors";
import { describeError } from "@/lib/http/errorMessage";
import AdminShell from "./AdminShell";
import { tabHref, toTab } from "./kit";
import { Overview, Funnel } from "./OverviewTab";
import { FinanceReport } from "./FinanceTab";
import { PayoutReviews } from "./PayoutReviewsTab";
import { Organizers } from "./OrganizersTab";
import { Orders, Payments, Refunds } from "./CommerceTabs";
import { Webhooks, UsagePurchases, Audit } from "./SystemTabs";
import { Admins } from "./AdminsTab";
import { Disputes, DisputeWarning } from "./DisputesTab";
import { Waitlist } from "./WaitlistTab";
import StepUp from "./StepUp";
import { loadError } from "@/lib/http/queryState";

/**
 * Operations (spec §16): enough to investigate payments, payouts and webhooks,
 * record manual refunds, and contain an organiser or event. Every action asks
 * for a reason; the API audit-logs it.
 */
export default function AdminPage({ consoleKey }: { consoleKey: string }) {
  const tab = toTab(useSearchParams().get("section"));
  const router = useRouter();
  const queryClient = useQueryClient();
  // Who's asking first: role, key and step-up, before any operations data.
  const me = useQuery({ queryKey: ["admin", "me"], queryFn: admin.me, retry: false });
  const open = !!me.data?.stepUpVerified && me.data.consoleKey === consoleKey;
  const overview = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: admin.overview,
    retry: false,
    enabled: open,
    // Chargeback deadlines are hours away: a dashboard left open must notice them.
    refetchInterval: 5 * 60_000,
  });

  // A step-up that lapses mid-session (12 h) sends the admin back to the code screen.
  useEffect(() => {
    return queryClient.getQueryCache().subscribe((e) => {
      const err = e.query.state.error;
      if (err instanceof ApiError && err.code === "ADMIN_STEP_UP_REQUIRED") {
        void queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
      }
    });
  }, [queryClient]);

  if (me.isLoading || (open && overview.isLoading))
    return <SkeletonRows count={4} className="mx-auto mt-16 max-w-4xl px-5" />;
  // Wrong key, or not an admin: the same "not found" either way.
  const wrongKey = !!me.data && me.data.consoleKey !== consoleKey;
  if (me.data && !wrongKey && !me.data.stepUpVerified) {
    return (
      <StepUp
        email={me.data.email}
        onVerified={() => void queryClient.invalidateQueries({ queryKey: ["admin"] })}
      />
    );
  }
  const error = loadError(me) ?? loadError(overview);
  if (error || wrongKey) {
    const hidden =
      wrongKey ||
      (error instanceof ApiError && (error.status === 404 || error.status === 403));
    return (
      <NoticeScreen
        title={hidden ? "Page not found" : "We couldn’t load operations"}
        description={
          hidden
            ? "This page isn’t available for your account."
            : describeError(error, "Please try again.")
        }
        actions={<Button href="/home">Back home</Button>}
      />
    );
  }

  if (!me.data) return null;

  return (
    <AdminShell tab={tab} me={me.data} overview={overview.data}>
      {tab === "overview" && overview.data && (
        <>
          <DisputeWarning
            count={overview.data.needsAttention.disputesUrgent ?? 0}
            onOpen={() => router.push(tabHref("disputes"))}
          />
          <Overview data={overview.data.needsAttention} go={(next) => router.push(tabHref(next))} />
          {overview.data.funnel && <Funnel data={overview.data.funnel} />}
        </>
      )}
      {tab === "revenue" && <FinanceReport />}
      {tab === "payouts" && <PayoutReviews />}
      {tab === "organizers" && <Organizers />}
      {tab === "orders" && <Orders />}
      {tab === "payments" && <Payments />}
      {tab === "refunds" && <Refunds />}
      {tab === "disputes" && <Disputes />}
      {tab === "webhooks" && <Webhooks />}
      {tab === "usage" && <UsagePurchases />}
      {tab === "audit" && <Audit />}
      {tab === "waitlist" && <Waitlist />}
      {tab === "admins" && <Admins myEmail={me.data.email} />}
    </AdminShell>
  );
}
