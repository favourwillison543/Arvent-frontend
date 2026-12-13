"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EYEBROW } from "@/components/ui/type";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { payouts, type AccountResolution } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

export const PAYOUTS_KEY = ["payouts", "account"] as const;

type Step = "account" | "confirm" | "code";

/**
 * Bank → resolve → confirm name and terms → emailed code → Paystack subaccount.
 * The resolved account is only valid for 15 minutes; an expired one sends the
 * organiser back to the first step with the API's message.
 */
export default function PayoutSetup({
  change,
  onClose,
}: {
  change: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const banks = useQuery({
    queryKey: ["payouts", "banks"],
    queryFn: payouts.banks,
    staleTime: 3_600_000,
  });

  const [step, setStep] = useState<Step>("account");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolution, setResolution] = useState<AccountResolution | null>(null);
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [consent, setConsent] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (cause) {
      setError(describeError(cause, fallback));
    } finally {
      setBusy(false);
    }
  };

  const resolve = () =>
    run(async () => {
      const answer = await payouts.resolve(bankCode, accountNumber);
      setResolution(answer);
      setNameConfirmed(false);
      setConsent(false);
      setStep("confirm");
    }, "We couldn’t check that account. Check the bank and number.");

  const sendCode = () =>
    run(async () => {
      if (!resolution) return;
      const answer = await payouts.sendCode(resolution.resolutionId);
      setSentTo(answer.sentTo);
      setStep("code");
    }, "We couldn’t send the code. Please try again.");

  const submit = () =>
    run(async () => {
      if (!resolution) return;
      const answer = await payouts.submit(
        {
          resolutionId: resolution.resolutionId,
          code: code.trim(),
          confirmAccountName: true,
          consentAccepted: true,
          consentVersion: resolution.consent.version,
          ...(businessName.trim() ? { businessName: businessName.trim() } : {}),
        },
        change,
      );
      await queryClient.invalidateQueries({ queryKey: PAYOUTS_KEY });
      toast.success(
        answer.heldForReview
          ? "Saved. Arvent will review this change before it is used."
          : "Payout account is ready for paid events.",
      );
      onClose();
    }, "We couldn’t save the payout account. Please try again.");

  return (
    <Modal
      title={change ? "Change payout account" : "Add payout account"}
      onClose={onClose}
      onBack={
        step !== "account" && !busy
          ? () => setStep(step === "code" ? "confirm" : "account")
          : undefined
      }
    >
      {step === "account" && (
        <div className="space-y-4">
          <Select
            label="Bank"
            value={bankCode}
            disabled={banks.isLoading}
            onChange={(e) => setBankCode(e.target.value)}
          >
            <option value="">
              {banks.isLoading ? "Loading banks…" : "Choose your bank"}
            </option>
            {(banks.data ?? []).map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.name}
              </option>
            ))}
          </Select>
          <Input
            label="Account number"
            hint="10-digit NUBAN"
            inputMode="numeric"
            maxLength={10}
            value={accountNumber}
            onChange={(e) =>
              setAccountNumber(e.target.value.replace(/\D/g, ""))
            }
          />
          {banks.error && (
            <p role="alert" className="text-sm text-destructive">
              {describeError(banks.error, "We couldn’t load the bank list.")}
            </p>
          )}
        </div>
      )}

      {step === "confirm" && resolution && (
        <div className="space-y-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Fact label="Account name" value={resolution.accountName} />
            <Fact
              label="Bank"
              value={`${resolution.bankName} · ${resolution.accountNumberMasked}`}
            />
          </dl>
          {resolution.sameAsCurrentAccount && (
            <p className="text-sm text-muted-foreground">
              This is already your payout account.
            </p>
          )}
          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4"
              checked={nameConfirmed}
              onChange={(e) => setNameConfirmed(e.target.checked)}
            />
            <span>This is the right account name.</span>
          </label>
          <Input
            label="Business or organiser name (optional)"
            hint="Shown on your payouts. Defaults to your name."
            value={businessName}
            maxLength={120}
            onChange={(e) => setBusinessName(e.target.value)}
          />
          <div className="rounded-field border border-border bg-dashboard p-4">
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-5 text-muted-foreground">
              {resolution.consent.text.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <label className="mt-3 flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>I agree to these payout terms.</span>
            </label>
          </div>
        </div>
      )}

      {step === "code" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            We sent a 6-digit code to {sentTo || "your email"}. It confirms this
            change is you.
          </p>
          <Input
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        {step === "account" && (
          <Button
            disabled={busy || !bankCode || accountNumber.length !== 10}
            onClick={() => void resolve()}
          >
            {busy ? "Checking…" : "Check account"}
          </Button>
        )}
        {step === "confirm" && (
          <Button
            disabled={
              busy ||
              !nameConfirmed ||
              !consent ||
              resolution?.sameAsCurrentAccount
            }
            onClick={() => void sendCode()}
          >
            {busy ? "Sending code…" : "Continue"}
          </Button>
        )}
        {step === "code" && (
          <Button
            disabled={busy || code.length !== 6}
            onClick={() => void submit()}
          >
            {busy ? "Saving…" : change ? "Change account" : "Add account"}
          </Button>
        )}
      </div>
    </Modal>
  );
}

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-field bg-dashboard p-4">
      <dt className={EYEBROW}>{label}</dt>
      <dd className="mt-1 break-words font-semibold">{value}</dd>
    </div>
  );
}
