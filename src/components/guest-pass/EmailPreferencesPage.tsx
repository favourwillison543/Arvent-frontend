"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Toggle } from "@/components/create-event/controls";
import Button from "@/components/ui/Button";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import NoticeScreen from "@/components/ui/NoticeScreen";
import {
  claimGuestPass,
  getGuestEmailPreferences,
  updateGuestEmailPreferences,
  type GuestEmailPreferences,
} from "@/lib/api/public";
import { describeError } from "@/lib/http/errorMessage";

/** The switches take their colours from an event theme; here they use the page's own. */
const SWITCH_COLOURS = {
  "--ink": "var(--foreground)",
  "--inv": "var(--background)",
  "--line": "var(--border)",
} as CSSProperties;

type State =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "ready"; eventName: string; preferences: GuestEmailPreferences };

/**
 * Turns one event's emails on or off for one guest. No account and no login: the
 * `agp_…` token in the link is traded for the pass cookie, which can read the
 * pass and change these two switches, nothing else.
 */
export function EmailPreferencesPage() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** Read once: it is gone from the address after the first look. */
  const linkToken = useRef<string | null>(null);

  useEffect(() => {
    linkToken.current ??= new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    const token = linkToken.current;

    // The token is a credential: drop it from the address bar and history.
    window.history.replaceState(null, "", window.location.pathname);

    const load = async () => {
      // No token after a reload: the pass cookie from the first visit still works.
      const pass = token ? (await claimGuestPass(token)).pass : null;
      const preferences = await getGuestEmailPreferences();

      setState({ kind: "ready", eventName: pass?.event?.name ?? "", preferences });
    };

    load().catch((cause) =>
      setState({
        kind: "invalid",
        message: describeError(cause, "This link is invalid or has expired. Open it again from your latest email."),
      }),
    );
  }, []);

  if (state.kind === "loading") return <LoadingScreen />;

  if (state.kind === "invalid") {
    return (
      <NoticeScreen
        eyebrow="Email preferences"
        title="This link can’t be used"
        description={state.message}
        actions={<Button href="/">Go to Arvent</Button>}
      />
    );
  }

  const { eventName, preferences } = state;

  const change = async (next: { updates?: boolean; reminders?: boolean }) => {
    if (busy) return;

    setBusy(true);
    setError("");
    try {
      // The pass cookie is shared: a link for another event, opened in another tab,
      // may have replaced it. Make sure this saves for the guest on this page.
      if (linkToken.current) await claimGuestPass(linkToken.current);
      setState({ ...state, preferences: await updateGuestEmailPreferences(next) });
    } catch (cause) {
      setError(describeError(cause, "We couldn’t save that. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <NoticeScreen
      eyebrow={eventName || "Email preferences"}
      title="Emails about this event"
      description={
        preferences.email
          ? `Choose what we send to ${preferences.email}. Changes are saved as you make them.`
          : "Choose what we send you. Changes are saved as you make them."
      }
      actions={
        <div className="w-full space-y-4 text-left" style={SWITCH_COLOURS} aria-busy={busy}>
          <Toggle
            label="Event updates"
            hint="When the date, time or place changes, or the host shares something important."
            checked={preferences.updates && !preferences.unsubscribedAll}
            onChange={(updates) => void change({ updates })}
          />
          <Toggle
            label="Reminders"
            hint="Shortly before the event."
            checked={preferences.reminders && !preferences.unsubscribedAll}
            onChange={(reminders) => void change({ reminders })}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      }
      note={
        preferences.unsubscribedAll
          ? "You’ve unsubscribed from all emails about this event. Turning one on starts them again."
          : "You’ll still get codes you ask for, your RSVP confirmation, and a notice if the event is cancelled."
      }
    />
  );
}
