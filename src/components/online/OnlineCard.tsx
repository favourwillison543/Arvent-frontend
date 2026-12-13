"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";
import { platformName, type EventDraft } from "@/components/create-event/draft";
import { attendance } from "@/lib/api/billing";
import { updateEvent } from "@/lib/api/events";
import { describeError } from "@/lib/http/errorMessage";

/**
 * Organiser's view of an online or hybrid event: whether guests can see the
 * joining link yet, a way to share it now, and how many joined online
 * (counted apart from door check-ins).
 */
export default function OnlineCard({
  eventId,
  draft,
  readOnly,
  onChanged,
}: {
  eventId: string;
  draft: EventDraft;
  readOnly: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const counts = useQuery({ queryKey: ["attendance", eventId], queryFn: () => attendance(eventId) });

  const releasedAt = draft.onlineReleasedAt ? new Date(draft.onlineReleasedAt) : null;
  const shared = !!releasedAt && releasedAt <= new Date();

  const share = async () => {
    setBusy(true);
    try {
      await updateEvent(eventId, { onlineAccessReleaseAt: new Date().toISOString() });
      toast.success("Guests who are going can now see the joining link.");
      onChanged();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t share the link."));
    } finally {
      setBusy(false);
    }
  };

  const online = counts.data?.online?.joined;
  const door = counts.data?.checkedIn.guests;

  return (
    <section className="rounded-sheet border border-border bg-surface p-5 sm:p-6">
      <SectionHeader
        align="start"
        eyebrow={draft.format === "hybrid" ? "In person and online" : "Online"}
        title={platformName(draft.onlinePlatform)}
        description={
          shared
            ? "Confirmed guests can see the joining link on their invitation."
            : "The joining link is hidden until you share it."
        }
      />
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Joined online</dt>
          <dd className="font-display text-xl font-bold tabular-nums">{online ?? "–"}</dd>
        </div>
        {draft.format === "hybrid" && (
          <div>
            <dt className="text-xs text-muted-foreground">Checked in at the door</dt>
            <dd className="font-display text-xl font-bold tabular-nums">{door ?? "–"}</dd>
          </div>
        )}
      </dl>
      {!shared && !readOnly && (
        <Button className="mt-4" size="sm" disabled={busy || !draft.onlineJoinUrl} onClick={() => void share()}>
          {busy ? "Sharing…" : "Share joining link now"}
        </Button>
      )}
    </section>
  );
}
