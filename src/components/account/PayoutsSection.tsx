"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SectionHeader from "@/components/ui/SectionHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import {
  emailVerification,
  payouts,
  type PayoutAccount,
} from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";
import PayoutSetup, { Fact, PAYOUTS_KEY } from "./PayoutSetupDialog";

const STATUS: Record<PayoutAccount["status"], string> = {
  active: "Active",
  change_pending_review: "Change under review",
  pending: "Setting up",
  superseded: "Replaced",
  rejected: "Not accepted",
};

/**
 * Account → Payouts (spec §5): the bank account Paystack settles ticket sales
 * to. Arvent never holds the money, so there is no balance here, only where it
 * goes and whether paid events can use it.
 */
export default function PayoutsSection() {
  const { user } = useAuth();
  const [setupOpen, setSetupOpen] = useState(false);
  const verified = user?.emailVerified !== false;
  // Sent here from an event's Tickets checklist: offer the way back once ready.
  const [returnTo, setReturnTo] = useState("");
  useEffect(() => {
    const to =
      new URLSearchParams(window.location.search).get("returnTo") ?? "";
    if (/^\/events\/[\w-]+(\/[\w-]+)?$/.test(to))
      queueMicrotask(() => setReturnTo(to));
  }, []);

  const state = useQuery({
    queryKey: PAYOUTS_KEY,
    queryFn: payouts.account,
    enabled: !!user && verified,
  });

  const active = state.data?.active ?? null;
  const review = state.data?.pendingReview ?? null;
  const rejected = state.data?.history.find((a) => a.status === "rejected");

  return (
    <section
      id="payouts"
      className="scroll-mt-6 rounded-panel border border-border bg-surface p-5 sm:p-7"
    >
      <SectionHeader
        className="max-w-xl"
        title="Payouts"
        description="The bank account your ticket sales are settled to, directly, on the settlement schedule. You receive 96% of each order’s ticket subtotal; Arvent’s share is 4%, and payment processing is paid from Arvent’s share, not yours. Arvent never holds your money."
      />

      {!user ? null : !verified ? (
        <VerifyEmail />
      ) : state.isLoading ? (
        <SkeletonRows count={2} className="mt-6" />
      ) : state.error ? (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {describeError(state.error, "We couldn’t load your payout details.")}
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {active ? (
            <AccountCard account={active} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No payout account yet. Add one before you publish an event with
              paid tickets. Free RSVP events don’t need it.
            </p>
          )}

          {review && (
            <div className="rounded-field border border-border bg-dashboard p-4 text-sm">
              <p className="font-semibold">A change is being reviewed</p>
              <p className="mt-1 text-muted-foreground">
                {review.bankName} · {review.accountNumberMasked}. Arvent checks
                unusual changes before they are used. New paid events can’t be
                published until the review is done.
              </p>
            </div>
          )}

          {!active && rejected?.rejectionReason && (
            <p className="text-sm text-destructive">
              {rejected.rejectionReason}
            </p>
          )}

          {state.data?.paymentsMode === "test" && (
            <p className="text-xs text-muted-foreground">
              Payments are in test mode: no real money moves.
            </p>
          )}

          <p className="text-sm font-semibold">
            {active && !review
              ? "✓ Ready for paid events"
              : review
                ? "Not ready: a change is under review"
                : "Not ready for paid events yet"}
          </p>

          <div className="flex flex-wrap gap-3">
            {!review && (
              <Button
                variant={active ? "outline" : "primary"}
                onClick={() => setSetupOpen(true)}
              >
                {active ? "Change payout account" : "Add payout account"}
              </Button>
            )}
            {returnTo && active && !review && (
              <Button href={returnTo}>Back to your event</Button>
            )}
          </div>
        </div>
      )}

      {setupOpen && (
        <PayoutSetup change={!!active} onClose={() => setSetupOpen(false)} />
      )}
    </section>
  );
}

function AccountCard({ account }: { account: PayoutAccount }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <Fact label="Status" value={STATUS[account.status]} />
      <Fact label="Bank" value={account.bankName} />
      <Fact label="Account number" value={account.accountNumberMasked} />
      <Fact label="Account name" value={account.accountName} />
    </dl>
  );
}


/** Payouts need a verified email: the step-up code is sent there. */
function VerifyEmail() {
  const queryClient = useQueryClient();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await emailVerification.request();
      setSent(true);
    } catch (cause) {
      setError(
        describeError(cause, "We couldn’t send the code. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await emailVerification.confirm(code.trim());
      await queryClient.invalidateQueries({ queryKey: ["auth"] });
      toast.success("Email verified.");
    } catch (cause) {
      setError(
        describeError(cause, "That code didn’t work. Check it and try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 max-w-sm space-y-4">
      <p className="text-sm text-muted-foreground">
        Verify your email first. We use it to confirm payout changes.
      </p>
      {sent && (
        <Input
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {sent ? (
          <>
            <Button
              disabled={busy || code.length !== 6}
              onClick={() => void confirm()}
            >
              {busy ? "Checking…" : "Verify email"}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => void send()}>
              Send a new code
            </Button>
          </>
        ) : (
          <Button disabled={busy} onClick={() => void send()}>
            {busy ? "Sending…" : "Send verification code"}
          </Button>
        )}
      </div>
    </div>
  );
}
