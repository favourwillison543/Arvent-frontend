"use client";

import { useState } from "react";

import Button from "@/components/ui/Button";
import FormError from "@/components/ui/FormError";
import Input from "@/components/ui/Input";
import { forgotPassword } from "@/lib/api/auth";
import { describeError } from "@/lib/http/errorMessage";
import { requiredEmailSchema } from "@/lib/validation/forms";

import AuthCard from "./AuthCard";

/**
 * Asks the API to email a reset link. The answer is the same whether or not
 * the email has an account, so this page never says which.
 */
export default function ForgotPasswordForm({
  onLogin,
}: {
  onLogin: () => void;
}) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = requiredEmailSchema.safeParse(email);
    if (!parsed.success) {
      setFieldError(
        parsed.error.issues[0]?.message ?? "Enter a valid email address.",
      );
      return;
    }
    setFieldError("");
    setError("");
    setBusy(true);
    try {
      await forgotPassword(parsed.data.toLowerCase());
      setSentTo(parsed.data);
    } catch (cause) {
      setError(
        describeError(cause, "We couldn’t send the link. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthCard
        title="Check your"
        accent="inbox."
        description={`If an Arvent account uses ${sentTo}, we’ve sent it a link to choose a new password. The link works for 30 minutes.`}
      >
        <div className="space-y-3">
          <Button type="button" onClick={onLogin} fullWidth size="lg">
            Back to log in
          </Button>
          <button
            type="button"
            onClick={() => setSentTo("")}
            className="w-full text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Use a different email
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your"
      accent="password?"
      description="Enter the email you signed up with and we’ll send you a link to choose a new one."
    >
      <form onSubmit={submit} noValidate aria-busy={busy} className="space-y-3">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError || undefined}
          autoFocus
        />
        <FormError
          message={error}
          className="rounded-field border border-destructive/40 bg-destructive/10 px-4 py-3"
        />
        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {busy ? "Sending…" : "Email me a link"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <button
          type="button"
          onClick={onLogin}
          className="font-semibold text-foreground underline underline-offset-4"
        >
          Log in
        </button>
      </p>
    </AuthCard>
  );
}
