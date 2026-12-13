"use client";

import { useState } from "react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import SectionHeader from "@/components/ui/SectionHeader";
import { admin } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";

/**
 * The second step for operations: a 6-digit code emailed to the admin, good
 * for this browser session for 12 hours. The API audit-logs each request,
 * success and failure.
 */
export default function StepUp({ email, onVerified }: { email: string; onVerified: () => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (cause) {
      setError(describeError(cause, fallback));
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      await admin.startStepUp();
      setSent(true);
    }, "We couldn’t send the code. Try again in a minute.");

  const verify = () =>
    run(async () => {
      await admin.verifyStepUp(code.trim());
      onVerified();
    }, "That code didn’t work.");

  return (
    <main className="mx-auto w-full max-w-md px-5 pb-16 pt-16">
      <Panel>
        <SectionHeader
          align="start"
          eyebrow="Arvent operations"
          title="Confirm it’s you"
          description={
            sent
              ? `We sent a 6-digit code to ${email}. It expires in 10 minutes.`
              : `We’ll email a 6-digit code to ${email}. It keeps operations open in this browser for 12 hours.`
          }
        />
        {sent ? (
          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^\d{6}$/.test(code.trim())) void verify();
            }}
          >
            <Input
              label="Code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              error={error || undefined}
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || code.length !== 6}>
                {busy ? "Checking…" : "Open operations"}
              </Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => void send()}>
                Send a new code
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-3">
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button disabled={busy} onClick={() => void send()}>
              {busy ? "Sending…" : "Email me a code"}
            </Button>
          </div>
        )}
      </Panel>
    </main>
  );
}
