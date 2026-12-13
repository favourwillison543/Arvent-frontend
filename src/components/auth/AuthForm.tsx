"use client";

import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import PasswordInput from "@/components/ui/PasswordInput";
import FormError from "@/components/ui/FormError";
import { describeError } from "@/lib/http/errorMessage";
import { normalizeNigerianPhone } from "@/lib/utils/phone";
import {
  authSchema,
  loginSchema,
  type AuthValues,
} from "@/lib/validation/auth";

import AuthPageShell from "./AuthPageShell";
import { fieldErrors, type FormField } from "./authErrors";
import { RETURN_TO_STORAGE_KEY, useAuthReturnTo } from "./useAuthReturnTo";

type AuthFormProps = {
  mode: "login" | "register";
  /**
   * `page` draws the whole screen (`/login`, `/register`); `dialog` draws the
   * card alone, inside the sign-in modal.
   */
  presentation?: "page" | "dialog";
  /** Where to land after signing in when there is no `?returnTo=` to read. */
  returnTo?: string;
  /** Called after a successful sign-in instead of navigating away. */
  onAuthenticated?: () => void;
  /** Called after sign-up instead of routing to the log-in page. */
  onRegistered?: () => void;
  /** Shows the forgot-password card (the modal passes this). */
  onForgot?: () => void;
  /** The sign-up hand-off notice: the account exists, the session does not. */
  justRegistered?: boolean;
};

export default function AuthForm({
  mode,
  presentation = "page",
  returnTo: fallbackReturnTo,
  onAuthenticated,
  onRegistered,
  onForgot,
  justRegistered: justRegisteredProp = false,
}: AuthFormProps) {
  const isRegister = mode === "register";
  const params = useSearchParams();
  const router = useRouter();
  const { login, register, logout, isLoggingIn, isRegistering, isLoggingOut } =
    useAuth();
  const {
    register: registerField,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<AuthValues>({
    resolver: zodResolver(
      isRegister ? authSchema : loginSchema,
    ) as Resolver<AuthValues>,
    defaultValues: { name: "", email: "", phone: "", password: "" },
  });
  const error = errors.root?.server?.message;
  const busy = isLoggingIn || isRegistering || isLoggingOut;
  const queryDestination = params.get("returnTo");
  /** Set by the sign-up flow: the account exists, the session does not. */
  const justRegistered =
    (justRegisteredProp || params.get("registered") === "1") && !isRegister;
  const { returnTo, returnToReady } = useAuthReturnTo(
    queryDestination,
    fallbackReturnTo,
  );

  const submit = handleSubmit(async (values) => {
    clearErrors();
    try {
      if (isRegister) {
        await register({
          name: values.name,
          email: values.email,
          // "0803 123 4567" and "+2348031234567" are the same number; the API
          // stores E.164, so the form hands it the canonical form.
          phoneNumber: normalizeNigerianPhone(values.phone),
          password: values.password,
        });

        /*
         * Signing up does not sign in. The API starts a session on register,
         * so it is ended here: `/login` sends a signed-in visitor straight to
         * /home, and arriving there on a session nobody chose — with a password
         * typed once, unchecked — is how an account gets created on a mistyped
         * email. A 401 means there was nothing to end; any other failure is
         * already covered by the proxy expiring the rejected pair.
         *
         * The stored `returnTo` is deliberately kept: the login that follows
         * reads it, so "sign up to see this event" still ends on that event.
         */
        try {
          await logout();
        } catch {}

        // In a dialog there is no route to change: the card becomes the log-in
        // card, with the same notice the page shows.
        if (onRegistered) {
          onRegistered();
          return;
        }

        router.replace("/login?registered=1");
        router.refresh();
        return;
      }

      await login({ email: values.email, password: values.password });
      try {
        sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
      } catch {}

      // A dialog caller (the sign-in modal) decides what happens next: usually
      // closing itself and refetching whatever the expired session interrupted.
      if (onAuthenticated) {
        onAuthenticated();
        return;
      }

      router.replace(returnTo);
      router.refresh();
    } catch (cause) {
      // A field message belongs under its input; only a failure with nowhere
      // to point — a wrong password, a rate limit — goes at the top.
      const byField = fieldErrors(cause);
      const entries = Object.entries(byField) as [FormField, string][];

      for (const [field, message] of entries) {
        setError(field, { type: "server", message });
      }

      if (!entries.length) {
        setError("root.server", {
          message: describeError(
            cause,
            isRegister
              ? "We couldn't create your account. Please try again."
              : "We couldn't sign you in. Please try again.",
          ),
        });
      }
    }
  });

  const otherHref = `/${isRegister ? "login" : "register"}`;

  const card = (
    <section className="w-full max-w-xl rounded-sheet bg-surface p-6 sm:px-8 sm:py-7">
      <h1 className="mt-3 font-display text-[clamp(1.6rem,2.6vw,2rem)] font-bold leading-[1.05] tracking-[-0.035em]">
        {isRegister ? (
          <>
            Make room for a{" "}
            <span className="font-accent text-[1.1em] font-normal italic tracking-normal">
              good time.
            </span>
          </>
        ) : (
          <>
            Welcome{" "}
            <span className="font-accent text-[1.1em] font-normal italic tracking-normal">
              back.
            </span>
          </>
        )}
      </h1>

      <p className="mt-2 text-sm text-muted-foreground">
        {isRegister
          ? "Create your organizer account to design and share your first invitation."
          : "Sign in to keep planning your event."}
      </p>

      {justRegistered ? (
        <p
          role="status"
          className="mt-4 rounded-field border border-status-going/40 bg-status-going/10 px-4 py-3 text-sm text-foreground"
        >
          Account created. Log in with the email and password you just chose.
        </p>
      ) : null}

      <form
        onSubmit={submit}
        noValidate
        aria-busy={busy}
        className="mt-4 space-y-3"
      >
        {isRegister ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Your name"
                autoComplete="name"
                {...registerField("name")}
                required
                error={errors.name?.message}
              />
              <Input
                label="Phone number"
                type="tel"
                autoComplete="tel"
                {...registerField("phone")}
                required
                error={errors.phone?.message}
              />
            </div>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              {...registerField("email")}
              required
              error={errors.email?.message}
            />
          </>
        ) : (
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            {...registerField("email")}
            required
            error={errors.email?.message}
          />
        )}
        <PasswordInput
          label="Password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          required
          {...registerField("password")}
          error={errors.password?.message}
          hint={isRegister ? "Use at least 10 characters." : undefined}
        />
        {!isRegister && onForgot && (
          <p className="-mt-1 text-right text-sm">
            <button
              type="button"
              onClick={onForgot}
              className="font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Forgot password?
            </button>
          </p>
        )}
        <FormError
          message={error}
          className="rounded-field border border-destructive/40 bg-destructive/10 px-4 py-3"
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          disabled={busy || !returnToReady}
        >
          {busy ? (
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
              />
              {isRegistering || isLoggingOut
                ? "Creating account…"
                : "Logging in…"}
            </span>
          ) : isRegister ? (
            "Create your account"
          ) : (
            "Log in"
          )}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        {isRegister ? "Already have an account?" : "New to Arvent?"}{" "}
        <Link
          href={otherHref}
          className="font-semibold text-foreground underline underline-offset-4"
        >
          {isRegister ? "Log in" : "Sign up"}
        </Link>
      </p>

      <p className="mt-5 text-center font-display text-sm font-bold tracking-[-0.02em] text-muted-foreground">
        One link. Know who&apos;s{" "}
        <span className="font-accent text-[1.1em] font-normal italic tracking-normal">
          actually coming.
        </span>
      </p>
    </section>
  );

  /*
   * A dialog draws the card and nothing else. The sign-in modal is opened from
   * the navbar, from a protected action, or when a session expires mid-edit:
   * the surface behind it already carries a wordmark and a way back, so a second
   * header inside the dialog would be the same link twice on one screen.
   */
  if (presentation === "dialog") {
    return <div className="w-full">{card}</div>;
  }

  return <AuthPageShell>{card}</AuthPageShell>;
}
