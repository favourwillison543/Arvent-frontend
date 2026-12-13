"use client";

import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import FormError from "@/components/ui/FormError";
import PasswordInput from "@/components/ui/PasswordInput";
import { resetPassword } from "@/lib/api/auth";
import { describeError } from "@/lib/http/errorMessage";

import AuthCard from "./AuthCard";

/**
 * Sets a new password from the emailed link. The token is in the URL
 * fragment (never sent to a server); it is read once and wiped from the
 * address bar so it doesn't linger in history.
 */
export default function ResetPasswordForm({
  onLogin,
  onForgot,
}: {
  onLogin: () => void;
  onForgot: () => void;
}) {
  // Client-only (the modal loads it with ssr: false), so the link's #token is readable on first render.
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "",
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Wipe the token from the address bar once it has been read.
  useEffect(() => {
    if (window.location.hash)
      window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < 10) next.password = "Use at least 10 characters.";
    else if (password.length > 128)
      next.password = "Use no more than 128 characters.";
    if (confirm !== password) next.confirm = "The passwords don’t match.";
    setErrors(next);
    if (next.password || next.confirm || !token) return;

    setError("");
    setBusy(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (cause) {
      setError(
        describeError(
          cause,
          "We couldn’t change your password. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthCard
        title="This link"
        accent="isn’t complete."
        description="Open the reset link from your email again, or ask for a new one."
      >
        <Button type="button" onClick={onForgot} fullWidth size="lg">
          Send a new link
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        title="Password"
        accent="changed."
        description="You’ve been signed out everywhere. Log in with your new password."
      >
        <Button type="button" onClick={onLogin} fullWidth size="lg">
          Log in
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Choose a new"
      accent="password."
      description="Use at least 10 characters."
    >
      <form onSubmit={submit} noValidate aria-busy={busy} className="space-y-3">
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          autoFocus
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <FormError
          message={error}
          className="rounded-field border border-destructive/40 bg-destructive/10 px-4 py-3"
        />
        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </Button>
      </form>
      {error && (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Link expired?{" "}
          <button
            type="button"
            onClick={onForgot}
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Send a new one
          </button>
        </p>
      )}
    </AuthCard>
  );
}
