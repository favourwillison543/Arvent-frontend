"use client";

import { Sparkles } from "lucide-react";

import Link from "next/link";
import { useMemo } from "react";
import Button from "@/components/ui/Button";
import {
  RsvpGlyph,
  rsvpValues,
} from "@/components/create-event/rsvpSymbols";
import { computeStats } from "@/lib/utils/seats";
import { GuestAvatar } from "@/components/ui/GuestAvatar";
import { usePages } from "@/components/ui/DataTable";
import SectionHeader from "@/components/ui/SectionHeader";
import { timeAgo, useDashboard } from "./ui";
import { useActions } from "./EventActions";
import { Glyph } from "./DashboardKit";
import { useEventMemories } from "@/hooks/useMemories";
import { ReconfirmationSummary } from "@/components/reconfirmation/ReconfirmationList";
import Panel from "@/components/ui/Panel";
import UsageCard from "@/components/usage/UsageCard";
import OnlineCard from "@/components/online/OnlineCard";
import DraftNotice from "./DraftNotice";


/**
 * How many faces the guest strip shows before it becomes a count. Twelve fit one
 * line on a phone and still leave the "+N" bubble inside the same row.
 */
const GOING_FACES = 12;

function MemoriesCard() {
  const { event } = useDashboard();
  const { gallery } = useEventMemories(event.id);
  const count = gallery?.total ?? 0;
  const enabled = event.memoryContributionsEnabled ?? true;
  const recent = (gallery?.photos ?? []).slice(0, 4);

  return (
    <Panel>
      <SectionHeader
        align="start"
        eyebrow="Event memories"
        title="Keep the good moments together"
        description={
          <>
            {count} photos ·{" "}
            {enabled ? "Guest contributions on" : "Contributions paused"}
          </>
        }
        icon={
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xl">
            <Sparkles className="size-5" aria-hidden />
          </span>
        }
      />

      {recent.length > 0 && (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {recent.map((photo) => (
            <span
              key={photo.id}
              className="relative aspect-square overflow-hidden rounded-panel bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.thumbnailUrl || photo.url}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover"
              />
            </span>
          ))}
        </div>
      )}

      <Link
        href={`/events/${event.id}/memories`}
        className="mt-5 inline-flex rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition hover:opacity-85"
      >
        Manage memories
      </Link>
    </Panel>
  );
}

function EventActivity() {
  const { event } = useDashboard();

  const activity = event.guests
    .flatMap((guest) => {
      const entries: { at: string; text: string }[] = [];

      if (guest.respondedAt) {
        entries.push({
          at: guest.respondedAt,
          text: `${guest.name} RSVP’d ${guest.rsvp === "declined" ? "Can’t go" : guest.rsvp
            }`,
        });
      }

      if (guest.checkedInAt) {
        entries.push({
          at: guest.checkedInAt,
          text: `${guest.name} checked in`,
        });
      }

      return entries;
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const { rows, pager } = usePages("Activity", activity, 8);

  return (
    <Panel>
      <SectionHeader
        title="Activity"
        description={activity.length ? "Replies and check-ins, newest first" : undefined}
      />
      <ul className="mt-4 space-y-1">
        {activity.length ? (
          rows.map((item, index) => (
            <li
              key={`${item.at}-${index}`}
              className="flex items-center gap-3 rounded-field px-1 py-2.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                <Glyph name="bell" size={18} />
              </span>
              <span className="min-w-0 flex-1 text-sm">{item.text}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {timeAgo(item.at)}
              </span>
            </li>
          ))
        ) : (
          <li className="py-5 text-sm text-muted-foreground">
            Event activity will show up here as guests respond.
          </li>
        )}
      </ul>
      {pager}
    </Panel>
  );
}

export default function EventDashboard() {
  const { event, retry } = useDashboard();
  const { open } = useActions();
  const stats = computeStats(event.guests, event.draft.capacity);
  const draft = event.draft;
  const values = rsvpValues(draft);

  const goingGuests = useMemo(
    () => event.guests.filter((guest) => guest.rsvp === "going"),
    [event.guests],
  );

  // People, not RSVPs: Ada + 2 is three people coming. The API's count covers the
  // whole guest list; the local sum is the fallback for an older API.
  const people = event.stats?.expectedAttendees ?? stats.headcount;

  const statusItems = [
    {
      label: people === 1 ? "Person going" : "People going",
      glyph: values.rsvpGoing,
      value: people,
      color: "var(--status-going)",
    },
    {
      label: "Maybe",
      glyph: values.rsvpMaybe,
      value: stats.maybe,
      color: "var(--status-maybe)",
    },
    {
      label: "Can’t go",
      glyph: values.rsvpNo,
      value: stats.declined,
      color: "var(--status-declined)",
    },
  ];

  return (
    <div className="w-full text-foreground">
      <DraftNotice />
      {/* 1. The three answers, in one row */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {statusItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => open("guests")}
            className="flex flex-col items-center gap-2 rounded-panel border border-border bg-surface px-2.5 py-3.5 text-center transition hover:opacity-90 sm:flex-row sm:gap-3 sm:px-4 sm:text-left"
          >
            <span
              className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-surface sm:size-12"
              style={{
                boxShadow: `inset 0 0 22px color-mix(in srgb, ${item.color} 28%, transparent)`,
              }}
            >
              <RsvpGlyph mode={draft.rsvpMode} value={item.glyph} size={24} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl font-bold leading-none">
                {item.value}
              </span>
              <span className="mt-0.5 block text-2xs font-semibold text-muted-foreground">
                {item.label}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* 2. Guests and activity on the left, memories on the right — the hero's
          columns, so the memories card sits under the poster and the activity
          under the title instead of on a grid of its own. */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* The glance: who is coming, in four strokes of the theme's ink — the
              heading, the three answers, the faces, the way in. The faces are
              drawn portraits (see `GuestAvatar`), never stored photos, and they
              overlap so forty guests still read as one strip instead of two rows
              of discs. */}
          {/* <Panel>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold leading-tight">
                  Guest list
                </h2>

                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {people} Going
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.maybe} Interested</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.declined} Can’t go</span>
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="shrink-0 rounded-full !text-[color:var(--ink)]"
                onClick={() => open("guests")}
              >
                View all
              </Button>
            </div>

            {goingGuests.length ? (
              <ul className="mt-5 -space-x-3 flex items-center">
                {goingGuests.slice(0, GOING_FACES).map((guest) => (
                  <li key={guest.id} className="relative">
                    <GuestAvatar
                      name={guest.name}
                      label={guest.name}
                      size={52}
                      className="ring-2 ring-[color:var(--ink)]/20"
                    />
                  </li>
                ))}

                {goingGuests.length > GOING_FACES && (
                  <li className="relative">
                    <button
                      type="button"
                      onClick={() => open("guests")}
                      aria-label={`See all ${goingGuests.length} guests going`}
                      className="grid size-[52px] place-items-center rounded-full bg-[color:var(--ink)] text-sm font-bold text-[color:var(--inv)] ring-2 ring-[color:var(--ink)]/20 transition hover:opacity-90"
                    >
                      +{goingGuests.length - GOING_FACES}
                    </button>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                The guest list will appear here when people RSVP.
              </p>
            )}
          </Panel> */}
          <EventActivity />
          {/* Stays on the page after the reconfirm modal closes: who confirmed,
              who dropped out, who hasn't answered, guest by guest. */}
          {event.reconfirmRound > 0 && (
            <Panel>
              <SectionHeader
                title="Reconfirmation"
                description="Answers to “are you still coming?”"
                actions={
                  <Button variant="outline" size="sm" className="!text-[color:var(--ink)]" href={`/events/${event.id}/reconfirm`}>
                    See answers
                  </Button>
                }
              />
              <div className="mt-4">
                <ReconfirmationSummary eventId={event.id} />
              </div>
            </Panel>
          )}


        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-5">
          <UsageCard eventId={event.id} readOnly={!!event.archivedAt} />

          <MemoriesCard />
          {event.draft.format !== "in_person" && (
            <OnlineCard
              eventId={event.id}
              draft={event.draft}
              readOnly={!!event.archivedAt}
              onChanged={retry}
            />
          )}
        </aside>
      </div>
    </div>
  );
}