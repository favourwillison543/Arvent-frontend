"use client";

import type { useGuest } from "@/hooks/useGuest";
import type { AttendanceMode, SubmitRsvpInput } from "@/lib/types/guest";
import { toRsvpChoice } from "@/lib/utils/rsvp";
import { Icon } from "@/components/ui/Icon";
import type { EventDraft } from "@/components/create-event/draft";
import RsvpCircles from "@/components/create-event/RsvpCircles";
import { ThemedRsvpForm } from "./ThemedRsvpForm";
import { RsvpActions, RsvpBar, RsvpPrompt, rsvpPrompt } from "./RsvpBlock";

type PanelProps = {
  draft: EventDraft;
  rsvpAccess: string;
  guestToken?: string;
  guestQuery: ReturnType<typeof useGuest>;
  newPass: string;
  canRsvp: boolean;
  /** No seats left and this guest has no RSVP yet: they can only say they can't come. */
  full?: boolean;
  chosen: string | null;
  onSelect: (value: string) => void;
  /** Opens "Access my guest pass" (new device recovery). */
  onRecover?: () => void;
  hostName?: string;
};

function Notices({
  guestQuery,
  guestToken,
}: Pick<PanelProps, "guestQuery" | "guestToken">) {
  return (
    <>
      {guestQuery.isLoading && guestToken && (
        <p role="status" className="ev-muted mb-2 text-center text-sm">
          Loading your personal invitation…
        </p>
      )}

      {guestQuery.error && guestToken && (
        <p role="alert" className="mb-2 text-center text-sm text-destructive">
          This personal RSVP link is invalid or expired.
        </p>
      )}
    </>
  );
}

const LOCKED =
  "This event uses a personal guest list. Open the invitation link sent to you to RSVP.";

/** The API's own words for EVENT_FULL, so the page and a refused RSVP say the same thing. */
export const EVENT_FULL =
  "This event has reached its guest capacity. RSVPs are now closed.";

function FullNotice({ onSelect }: Pick<PanelProps, "onSelect">) {
  return (
    <p className="ev-muted text-center text-sm">
      {EVENT_FULL}{" "}
      <button
        type="button"
        onClick={() => onSelect("declined")}
        className="font-semibold underline underline-offset-2"
      >
        Tell the host you can’t come
      </button>
    </p>
  );
}

function RecoverLink({ onRecover }: { onRecover: () => void }) {
  return (
    <p className="ev-muted text-center text-xs">
      Already replied on another device?{" "}
      <button
        type="button"
        onClick={onRecover}
        className="font-semibold underline underline-offset-2"
      >
        Access my guest pass
      </button>
    </p>
  );
}

/*
 * No card: the RSVP button sits straight under the poster on the event's own
 * canvas. The guest's status, reconfirmation, arrival update and pass live in
 * the floating chat box (`GuestStatusDock`), not here.
 */
export function RsvpPanel(props: PanelProps) {
  const { draft, rsvpAccess, canRsvp, full, chosen, onSelect } = props;

  return (
    <div>
      <Notices {...props} />

      {canRsvp && full ? (
        <FullNotice onSelect={onSelect} />
      ) : canRsvp ? (
        <>
          <RsvpPrompt rsvpAccess={rsvpAccess} />

          <RsvpActions
            draft={draft}
            size="lg"
            chosen={chosen}
            onSelect={onSelect}
          />
        </>
      ) : (
        <p className="ev-muted text-center text-sm">{LOCKED}</p>
      )}

      {!props.guestQuery.guest && props.onRecover && (
        <div className="mt-3">
          <RecoverLink onRecover={props.onRecover} />
        </div>
      )}
    </div>
  );
}

/**
 * The phone bar: the original `RsvpBar` plate (same colours as before) with the
 * two answers. The recover link sits under them for a guest with no session.
 */
export function RsvpMobileBar(props: PanelProps) {
  const { draft, canRsvp, full, chosen, onSelect } = props;
  const showRecover = !props.guestQuery.guest && !!props.onRecover;

  return (
    <RsvpBar stacked={canRsvp && full}>
      {canRsvp && full ? (
        <FullNotice onSelect={onSelect} />
      ) : canRsvp ? (
        <RsvpActions draft={draft} chosen={chosen} onSelect={onSelect} />
      ) : (
        <p className="ev-muted px-3 py-2 text-center text-xs">{LOCKED}</p>
      )}

      {showRecover && (
        <div className={canRsvp && full ? undefined : "px-2 pb-1 pt-2"}>
          <RecoverLink onRecover={props.onRecover!} />
        </div>
      )}
    </RsvpBar>
  );
}

/** Phone-only spacer so the fixed bar never covers the last lines of the page. */
export function RsvpMobileFooter() {
  return (
    <div
      aria-hidden
      className="h-[calc(8rem+env(safe-area-inset-bottom))] lg:hidden"
    />
  );
}

type SheetProps = {
  open: boolean;
  /** The answer in the invitation's words (`going` | `maybe` | `declined`). */
  status: string | null;
  rsvpAccess: string;
  full?: boolean;
  draft: EventDraft;
  name: string;
  email: string;
  phone: string;
  additionalGuests: number;
  maxAdditionalGuests: number;
  /** The guest's saved answer on a hybrid event. */
  attendanceMode?: AttendanceMode;
  disabled: boolean;
  error: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  onSubmit: (data: SubmitRsvpInput) => Promise<void>;
};

export function RsvpSheet({
  open,
  status,
  rsvpAccess,
  full = false,
  draft,
  name,
  email,
  phone,
  additionalGuests,
  maxAdditionalGuests,
  attendanceMode,
  disabled,
  error,
  onSelect,
  onClose,
  onSubmit,
}: SheetProps) {
  if (!open) return null;

  const choice = full ? "declined" : (toRsvpChoice(status) ?? "going");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your RSVP"
        className="ev-panel flex max-h-[88svh] w-full max-w-md flex-col overflow-hidden rounded-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="ev-faint text-2xs font-semibold uppercase tracking-[0.16em]">
                {rsvpPrompt(rsvpAccess)}
              </p>
              <h2 className="mt-1 truncate font-display text-xl font-bold">
                {draft.title || "Your RSVP"}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="ev-muted -mr-1 grid size-9 shrink-0 place-items-center rounded-full transition hover:bg-[color:var(--ev-surface)] hover:text-[color:var(--ink)]"
            >
              <Icon name="close" />
            </button>
          </div>

          <div
            className="mt-3 rounded-field border p-2.5 sm:mt-4 sm:p-3"
            style={{
              borderColor: "var(--line)",
              background: "var(--ev-surface)",
            }}
          >
            {full ? (
              <p className="ev-muted text-center text-sm">
                {EVENT_FULL} You can still tell the host you can’t come.
              </p>
            ) : (
              <RsvpCircles draft={draft} chosen={choice} onSelect={onSelect} />
            )}
          </div>

          <ThemedRsvpForm
            status={choice}
            initialName={name}
            initialEmail={email}
            initialPhone={phone}
            initialAdditionalGuests={additionalGuests}
            maxAdditionalGuests={maxAdditionalGuests}
            hybrid={draft.format === "hybrid"}
            initialAttendance={attendanceMode}
            disabled={disabled}
            error={error}
            onSubmit={onSubmit}
          />
        </div>
      </div>
    </div>
  );
}