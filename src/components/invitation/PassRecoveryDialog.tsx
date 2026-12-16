"use client";

import { useId, useState, type FormEvent } from "react";

import {
  requestPassRecoveryCode,
  requestTicketAccessCode,
  verifyPassRecoveryCode,
  verifyTicketAccessCode,
} from "@/lib/api/public";
import { describeError } from "@/lib/http/errorMessage";
import type { Guest } from "@/lib/types/guest";
import { rememberGuestSlug } from "@/lib/utils/guestSlug";
import { Icon } from "@/components/ui/Icon";

/** The two ways in. Same steps, different reference and different words. */
const KINDS = {
  pass: {
    eyebrow: "Already replied?",
    title: "Access my guest pass",
    intro: "Enter the reference on your guest pass. We’ll email a code to the address you RSVP’d with.",
    label: "Pass reference",
    placeholder: "K7M2-P9QX",
    pattern: "[0-9A-Za-z]{4}-?[0-9A-Za-z]{4}",
    hint: "The reference on your guest pass, like K7M2-P9QX",
    sent: "If that reference is on the guest list, a 6-digit code is on its way to the email on the RSVP. It expires in 10 minutes.",
    open: "Open my pass",
    request: requestPassRecoveryCode,
    verify: verifyPassRecoveryCode,
  },
  ticket: {
    eyebrow: "Have a ticket?",
    title: "Access as a guest",
    intro: "Enter the reference on your ticket, or the order reference from your email. We’ll send a code to the address that bought it.",
    label: "Ticket or order reference",
    placeholder: "7K2P9-XQ4M3",
    pattern: "[0-9A-Za-z][0-9A-Za-z \\-]{8,22}",
    hint: "Like 7K2P9-XQ4M3, or AO-7K2P9-XQ4M3 for an order",
    sent: "If that reference belongs to a valid ticket for this event, a 6-digit code is on its way to the email that bought it. It expires in 10 minutes.",
    open: "Open the guest page",
    request: requestTicketAccessCode,
    verify: verifyTicketAccessCode,
  },
} as const;

/**
 * "Access my guest pass" on a new phone or browser, and "Have a ticket? Access
 * as a guest" for someone who bought a ticket.
 *
 * 1. The guest types the reference printed on their pass or ticket.
 * 2. The API emails a 6-digit code to the address on the RSVP or order — never to
 *    one typed here, and the answer is the same whether or not the reference exists.
 * 3. The code signs this device in for this event with the API's httpOnly cookie;
 *    the invitation then shows them as a guest.
 */
export function PassRecoveryDialog({
  kind = "pass",
  slug,
  open,
  onClose,
  onRecovered,
}: {
  kind?: keyof typeof KINDS;
  slug: string;
  open: boolean;
  onClose: () => void;
  onRecovered: (guest: Guest) => void;
}) {
  const words = KINDS[kind];
  const refId = useId();
  const codeId = useId();
  const [step, setStep] = useState<"reference" | "code">("reference");
  const [reference, setReference] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const close = () => {
    setStep("reference");
    setCode("");
    setError("");
    onClose();
  };

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await words.request(slug, reference.trim());
      setStep("code");
    } catch (cause) {
      setError(describeError(cause, "We couldn’t send a code. Try again in a minute."));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const guest = await words.verify(slug, reference.trim(), code.trim());
      rememberGuestSlug(slug);
      onRecovered(guest);
      close();
    } catch (cause) {
      setError(describeError(cause, "That code didn’t work. Check it and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={words.title}
        className="ev-panel w-full max-w-md rounded-panel px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="ev-faint text-2xs font-semibold uppercase tracking-[0.16em]">
              {words.eyebrow}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold">{words.title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="ev-muted -mr-1 grid size-9 shrink-0 place-items-center rounded-full transition hover:bg-[color:var(--ev-surface)] hover:text-[color:var(--ink)]"
          >
            <Icon name="close" />
          </button>
        </div>

        {step === "reference" ? (
          <form className="mt-4 flex flex-col gap-3" onSubmit={requestCode}>
            <p className="ev-muted text-sm">{words.intro}</p>
            <div className="flex flex-col gap-0.5">
              <label htmlFor={refId} className="ev-rsvp-label">
                {words.label}
              </label>
              <input
                id={refId}
                className="ev-field uppercase tracking-[0.12em]"
                placeholder={words.placeholder}
                autoComplete="off"
                required
                pattern={words.pattern}
                title={words.hint}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <Footer busy={busy} error={error} label="Email me a code" />
          </form>
        ) : (
          <form className="mt-4 flex flex-col gap-3" onSubmit={verify}>
            <p className="ev-muted text-sm">{words.sent}</p>
            <div className="flex flex-col gap-0.5">
              <label htmlFor={codeId} className="ev-rsvp-label">
                Code
              </label>
              <input
                id={codeId}
                className="ev-field tracking-[0.3em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Footer busy={busy} error={error} label={words.open} />
            <button
              type="button"
              className="ev-muted text-xs underline underline-offset-2"
              onClick={() => setStep("reference")}
            >
              Use a different reference
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Footer({ busy, error, label }: { busy: boolean; error: string; label: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="ev-accent flex h-11 w-full items-center justify-center rounded-full px-6 text-xs font-semibold uppercase tracking-[0.16em] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Please wait…" : label}
      </button>
    </>
  );
}
