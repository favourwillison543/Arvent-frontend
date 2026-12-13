"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { checkout } from "@/lib/api/billing";
import { describeError } from "@/lib/http/errorMessage";

/** Lost tickets: the same answer whether or not the email bought any. */
export function TicketRecovery({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await checkout.recover(email.trim());
      setSent(true);
    } catch (cause) {
      setError(
        describeError(cause, "We couldn’t send that. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Find my tickets" onClose={onClose}>
      {sent ? (
        <p className="text-sm text-muted-foreground">
          If that email bought tickets, we’ve sent it a link to them. Check your
          inbox.
        </p>
      ) : (
        <Input
          label="Email you bought with"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          {sent ? "Done" : "Cancel"}
        </Button>
        {!sent && (
          <Button
            disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())}
            onClick={() => void send()}
          >
            {busy ? "Sending…" : "Send link"}
          </Button>
        )}
      </div>
    </Modal>
  );
}
