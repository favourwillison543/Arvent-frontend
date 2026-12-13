"use client";

import FieldRow from "@/components/ui/FieldRow";
import Select from "@/components/ui/Select";
import { useAuth } from "@/hooks/useAuth";
import { useLinkableEvents } from "@/hooks/useMomentManage";
import type { MomentEvent, MomentKind } from "@/lib/types/moment";

import { kinds } from "./data";

const RULE: Record<"invitation" | "stat", { label: string; hint: string; none: string }> = {
  invitation: {
    label: "Link an upcoming event (optional)",
    hint: "Only your upcoming events are listed. Guests can open its invitation from this card.",
    none: "You have no upcoming events. That’s fine: this card stands on its own.",
  },
  stat: {
    label: "Link an event that has ended (optional)",
    hint: "Only your past events are listed. The card can then say how many came.",
    none: "You have no past events to link. That’s fine: this card stands on its own.",
  },
};

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

/**
 * The optional event a Moment points to. It always starts on "No event", only
 * lists the organiser's events that fit this type, and is never filled in
 * automatically. Announcement and Milestone have no link, so nothing renders.
 */
export default function EventLinkField({
  kind,
  value,
  current,
  onChange,
}: {
  kind: MomentKind;
  value: string;
  /** The event already linked when editing, kept as an option even if it no longer fits. */
  current?: MomentEvent | null;
  onChange: (eventId: string) => void;
}) {
  const link = kinds[kind].link;
  const { isAuthenticated } = useAuth();
  const { events, loading, error } = useLinkableEvents(kind, !!link);
  if (!link) return null;
  const rule = RULE[link];

  if (!isAuthenticated) {
    return <p className="ev-faint text-center text-2xs leading-relaxed">Sign in to link this card to one of your events.</p>;
  }

  const keepCurrent = current && current.id === value && !events.some((e) => e.id === current.id);

  return (
    <div>
      <FieldRow icon="calendar">
        <Select
          variant="bare"
          aria-label={rule.label}
          value={value}
          disabled={loading}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">No event: this card stands on its own</option>
          {keepCurrent && <option value={current.id}>{current.name} (linked now)</option>}
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
              {ev.startAt ? ` · ${when(ev.startAt)}` : ""}
            </option>
          ))}
        </Select>
      </FieldRow>
      <p className="ev-faint mt-1.5 text-center text-2xs leading-relaxed">
        {error
          ? "We couldn’t load your events. The card can still be saved without one."
          : !loading && events.length === 0 && !keepCurrent
            ? rule.none
            : rule.hint}
      </p>
    </div>
  );
}
