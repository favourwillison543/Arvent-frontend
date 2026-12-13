"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

import type { ArrivalStatus, Guest } from "@/lib/types/guest";
import { Icon } from "@/components/ui/Icon";
import { GuestAvatar } from "@/components/ui/GuestAvatar";

import { GuestStatusCard } from "./RSVPStatus";

/**
 * The guest's status as a chat box, fixed bottom-right.
 *
 * Desktop: open by default, so it is visible without a click.
 * Phone: a pill with a short chip text; it opens on tap, and by itself when the
 * host has asked the guest to reconfirm.
 *
 * `position: fixed` is set inline on the wrapper on purpose: `.ev-panel` was
 * overriding the class and leaving the box in the page flow.
 */
export default function GuestStatusDock({
  guest,
  hostName = "The host",
  onReconfirm,
  onArrival,
  busy = false,
  passLink = "",
}: {
  guest: Guest | null;
  hostName?: string;
  onReconfirm: (attending: boolean) => Promise<unknown>;
  onArrival: (status: ArrivalStatus | null) => Promise<unknown>;
  busy?: boolean;
  passLink?: string;
}) {
  const [desktopClosed, setDesktopClosed] = useState(false);
  const [mobileOpenState, setMobileOpenState] = useState<boolean | null>(null);

  if (!guest || !guest.rsvpStatus) return null;

  const asked =
    guest.reconfirmationStatus === "asked" && guest.rsvpStatus !== "not_going";

  // Phone: closed unless the host is asking something.
  const mobileOpen = mobileOpenState ?? asked;

  const chip = asked
    ? "Reconfirm if you’re still coming"
    : "Update the organiser";

  const openIt = () => {
    setMobileOpenState(true);
    setDesktopClosed(false);
  };

  const closeIt = () => {
    setMobileOpenState(false);
    setDesktopClosed(true);
  };

  return (
    <div
      style={{ position: "fixed" }}
      className="right-3 bottom-[calc(var(--app-bottom-nav-h,0px)+env(safe-area-inset-bottom)+4.5rem)] z-30 flex flex-col items-end gap-2 lg:right-5 lg:bottom-5"
    >
      {/* Pill: phone default, and desktop once the box is closed. */}
      <button
        type="button"
        aria-label={chip}
        onClick={openIt}
        className={`ev-panel items-center gap-1.5 rounded-full py-2 pl-3 pr-3.5 text-xs font-semibold text-[color:var(--ink)] shadow-lg transition hover:scale-[1.02] ${
          mobileOpen ? "hidden" : "flex"
        } ${desktopClosed ? "lg:flex" : "lg:hidden"}`}
      >
        <span className="relative grid size-5 place-items-center">
          <MessageCircle aria-hidden className="size-4" />
          {asked && (
            <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-destructive" />
          )}
        </span>
        {chip}
      </button>

      {/* Box: desktop default, and phone once opened. */}
      <div
        role="complementary"
        aria-label="Your RSVP"
        className={`ev-panel w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-[18px] text-[color:var(--ink)] shadow-lg ${
          mobileOpen ? "block" : "hidden"
        } ${desktopClosed ? "lg:hidden" : "lg:block"}`}
      >
        <div className="flex items-center gap-2 border-b border-[color:var(--ink)]/10 px-3 py-2">
          <GuestAvatar name={hostName} size={28} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{hostName}</p>
            <span
              className="mt-0.5 inline-block max-w-full truncate rounded-full border px-2 py-px text-2xs font-semibold"
              style={{
                borderColor: "var(--line)",
                background: "var(--ev-surface)",
              }}
            >
              {chip}
            </span>
          </div>

          <button
            type="button"
            aria-label="Minimise"
            onClick={closeIt}
            className="ev-muted grid size-7 shrink-0 place-items-center rounded-full transition hover:bg-[color:var(--ev-surface)] hover:text-[color:var(--ink)]"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="max-h-[50svh] overflow-y-auto p-3">
          <GuestStatusCard
            variant="panel"
            guest={guest}
            busy={busy}
            onReconfirm={onReconfirm}
            onArrival={onArrival}
            passLink={passLink}
          />
        </div>
      </div>
    </div>
  );
}