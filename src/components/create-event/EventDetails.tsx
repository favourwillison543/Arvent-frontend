import type { ReactNode } from "react";

import DateField from "@/components/ui/DateField";
import FieldRow from "@/components/ui/FieldRow";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { EVENT_TITLE } from "@/components/ui/Container";
import { FREE_SEATS, MAX_SEATS, SEAT_PRICE_KOBO, seatOptionFor } from "@/lib/utils/seatOptions";
import { naira } from "@/lib/api/billing";
import { fonts } from "./themes";
import { onlinePlatforms, type Errors, type EventDraft, type Update } from "./draft";

const formats: [EventDraft["format"], string][] = [
  ["in_person", "In person"],
  ["online", "Online"],
  ["hybrid", "In person and online"],
];

const eventTypes: [EventDraft["eventType"], string][] = [
  ["party", "Party"],
  ["birthday", "Birthday"],
  ["wedding", "Wedding"],
  ["ceremony", "Ceremony"],
  ["dinner", "Dinner"],
  ["conference", "Conference"],
  ["meetup", "Meetup"],
  ["other", "Other"],
];

/** Half-hour steps, 24h — the same strings the API stores (`18:00`). */
const times = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, "0");
  return `${hour}:${index % 2 === 0 ? "00" : "30"}`;
});


export default function EventDetails({
  draft,
  update,
  errors,
  afterTitle,
}: {
  draft: EventDraft;
  update: Update;
  errors: Errors;
  afterTitle?: ReactNode;
}) {
  const font = fonts.find((f) => f.id === draft.fontId) ?? fonts[0];
  // Seats that cost nothing more: the 30 every event includes, or what an edited event already has.
  const paidFor = draft.seatsPaidFor ?? FREE_SEATS;
  const seatOption = seatOptionFor(Number(draft.capacity), paidFor);

  return (
    <div className="space-y-6">
      {/* Title + style. The title is the page, so it gets the display size and
          the font chips sit under it — pick the type, see it applied. The card
          is the one place in the form with air in it: everything under it is a
          tight stack of answers, so the two beats read as two beats. */}
      <div>
        <div className="rounded-panel border border-border bg-surface px-4 pb-2.5 pt-4 backdrop-blur-sticky transition-colors focus-within:border-foreground">
          <Input
            variant="bare"
            aria-label="Event name"
            value={draft.title}
            maxLength={60}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Untitled event"
            className={`${EVENT_TITLE} placeholder:text-foreground/60! ${font.className}`}
          />

          {/* The chip previews the font, so the four you did not pick are set in
              their own face with no pill around them: only the choice in play is
              filled. Six boxes at once would out-shout the title. */}
          <div
            className="mt-1.5 flex items-center gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Title style"
          >
            {fonts.map((f) => {
              const on = f.id === draft.fontId;

              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update("fontId", f.id)}
                  className={[
                    "inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-base font-semibold whitespace-nowrap transition-colors sm:min-h-9",
                    f.className,
                    on
                      ? "bg-foreground text-background"
                      : "text-foreground/75 hover:text-foreground",
                  ].join(" ")}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>
        {errors.title && (
          <p className="mt-1 px-1 text-2xs text-destructive-ink">
            {errors.title}
          </p>
        )}
      </div>

      {afterTitle}

      {/* The answers themselves, on Partiful's 6px rhythm: one stack, so the
          rows read as a single card of answers rather than eight loose fields.
          The title and this stack are the two beats of the form. */}
      <div className="space-y-1.5">
        <FieldRow icon="sparkle">
          <Select
            variant="bare"
            aria-label="Event type"
            value={draft.eventType}
            onChange={(e) =>
              update("eventType", e.target.value as EventDraft["eventType"])
            }
          >
            {eventTypes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FieldRow>

        {/* One row, three answers to "when": our own date grid and two half-hour
            pickers. The border belongs to the row, so it reads as one field.
            The widths are measured to fit one phone line at 375 — 104 + 76 + 76
            plus the dash and the gaps is 292 of the 311 inside the row — so
            neither `18:30` nor the date has to truncate. Under 350 it wraps. */}
        <FieldRow icon="calendar" error={errors.date}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <DateField
              value={draft.date}
              ariaLabel="Date"
              wrapperClassName="min-w-26 flex-1"
              onChange={(next) => update("date", next)}
            />

            <Select
              variant="bare"
              align="end"
              wrapperClassName="w-19 shrink-0"
              aria-label="Start time"
              value={draft.startTime}
              onChange={(event) => update("startTime", event.target.value)}
            >
              {times.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </Select>

            <span aria-hidden="true" className="text-muted-foreground/60">
              –
            </span>

            <Select
              variant="bare"
              align="end"
              wrapperClassName="w-19 shrink-0"
              aria-label="End time"
              value={draft.endTime}
              onChange={(event) => update("endTime", event.target.value)}
            >
              <option value="">– –</option>
              {times.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </Select>
          </div>
        </FieldRow>

        <FieldRow icon="crown">
          <Input
            variant="bare"
            aria-label="Hosted by"
            value={draft.host}
            onChange={(e) => update("host", e.target.value)}
            placeholder="Hosted by (optional)"
          />
        </FieldRow>

        <FieldRow icon="globe">
          <Select
            variant="bare"
            aria-label="Where it happens"
            value={draft.format}
            onChange={(event) => update("format", event.target.value as EventDraft["format"])}
          >
            {formats.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FieldRow>

        {draft.format !== "online" && (
          <>
            <FieldRow icon="pin" error={errors.venue}>
              <Input
                variant="bare"
                aria-label="Location"
                value={draft.venue}
                maxLength={200}
                onChange={(e) => update("venue", e.target.value)}
                placeholder="Location or venue"
              />
            </FieldRow>

            <FieldRow icon="pin">
              <Input
                variant="bare"
                aria-label="Address or area"
                value={draft.address}
                onChange={(e) => update("address", e.target.value)}
                placeholder="Address or area (optional)"
              />
            </FieldRow>

            <FieldRow icon="pin">
              <Input
                variant="bare"
                aria-label="City"
                value={draft.city}
                maxLength={120}
                autoComplete="address-level2"
                onChange={(e) => update("city", e.target.value)}
                placeholder="City, e.g. Lagos (helps people find it in Discover)"
              />
            </FieldRow>
          </>
        )}

        {draft.format !== "in_person" && (
          <>
            <FieldRow icon="globe" error={errors.onlinePlatform}>
              <Select
                variant="bare"
                aria-label="Online platform"
                value={draft.onlinePlatform}
                onChange={(event) =>
                  update("onlinePlatform", event.target.value as EventDraft["onlinePlatform"])
                }
              >
                <option value="">Online platform</option>
                {onlinePlatforms.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FieldRow>

            <FieldRow icon="link" error={errors.onlineJoinUrl}>
              <Input
                variant="bare"
                aria-label="Joining link"
                type="url"
                inputMode="url"
                maxLength={1000}
                value={draft.onlineJoinUrl}
                onChange={(e) => update("onlineJoinUrl", e.target.value)}
                placeholder="Meeting or livestream link (https://…)"
              />
            </FieldRow>

            <FieldRow icon="link">
              <Input
                variant="bare"
                aria-label="Passcode"
                maxLength={200}
                autoComplete="off"
                value={draft.onlineJoinPassword}
                onChange={(e) => update("onlineJoinPassword", e.target.value)}
                placeholder="Passcode (optional)"
              />
            </FieldRow>

            <FieldRow icon="text" top>
              <Textarea
                variant="bare"
                aria-label="Joining instructions"
                rows={2}
                maxLength={2000}
                value={draft.onlineJoinInstructions}
                onChange={(e) => update("onlineJoinInstructions", e.target.value)}
                placeholder="How to join (optional)"
              />
            </FieldRow>

            <FieldRow icon="eye">
              <Select
                variant="bare"
                aria-label="When guests get the link"
                value={draft.onlineShare}
                onChange={(event) =>
                  update("onlineShare", event.target.value as EventDraft["onlineShare"])
                }
              >
                <option value="later">Share the link later</option>
                <option value="now">Show the link to confirmed guests now</option>
              </Select>
            </FieldRow>
            <p className="-mt-1 px-1 text-xs text-muted-foreground">
              The link is private. It never appears on the public page; only
              {draft.paidTickets ? " ticket holders" : " guests who are going"} see it, once you share it.
            </p>
          </>
        )}

        <FieldRow icon="people" error={errors.capacity}>
          <Input
            variant="bare"
            aria-label="Spots"
            type="number"
            min={1}
            max={Math.max(MAX_SEATS, paidFor)}
            inputMode="numeric"
            value={draft.capacity}
            onChange={(e) => update("capacity", e.target.value)}
            placeholder={`Spots (${paidFor} included)`}
          />
        </FieldRow>
        {seatOption && (
          <p className="-mt-1 px-1 text-xs text-muted-foreground">
            This event has {paidFor} spots.{" "}
            {seatOption === Number(draft.capacity) ? "For" : "The next size is"}{" "}
            {seatOption.toLocaleString("en-NG")}:{" "}
            <span className="font-semibold text-foreground">
              {(seatOption - paidFor).toLocaleString("en-NG")} more for {naira((seatOption - paidFor) * SEAT_PRICE_KOBO)}
            </span>
            , paid once for this event after you save.
          </p>
        )}

        <FieldRow icon="text" top error={errors.description}>
          <Textarea
            variant="bare"
            aria-label="Description"
            rows={3}
            maxLength={5000}
            value={draft.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Describe your event: dress code, parking, anything guests should know."
          />
        </FieldRow>
      </div>
    </div>
  );
}

