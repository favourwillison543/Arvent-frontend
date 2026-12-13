"use client";

import { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import SectionHeader from "@/components/ui/SectionHeader";
import Select from "@/components/ui/Select";
import type { EventDraft } from "@/components/create-event/draft";
import { fonts, themes, themeStyle } from "@/components/create-event/themes";
import { updateEvent } from "@/lib/api/events";
import { describeError } from "@/lib/http/errorMessage";
import type { PassStyle } from "@/lib/types/event";

import TicketCard from "./TicketCard";

/** Themes a ticket can wear: the invitation catalogue, without the Memories cards. */
const PASS_THEMES = themes.filter((theme) => !theme.id.startsWith("moment-"));
const ACCENTS = ["#111111", "#e11d48", "#f59e0b", "#16a34a", "#2563eb", "#7c3aed"];
const NOTE_MAX = 140;

/**
 * The organiser's ticket designer (spec §7): theme, font, accent colour,
 * classic or tear-off layout, the event image and a note on every ticket,
 * with a live preview of exactly what buyers get. The same look is used on
 * guest passes and the door list.
 */
export default function TicketLook({
  eventId,
  draft,
  passStyle,
  readOnly,
  onSaved,
}: {
  eventId: string;
  draft: EventDraft;
  passStyle: PassStyle | null;
  readOnly: boolean;
  onSaved: () => void;
}) {
  const [style, setStyle] = useState<PassStyle>(passStyle ?? {});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof PassStyle>(key: K, value: PassStyle[K]) =>
    setStyle((s) => ({ ...s, [key]: value }));

  const theme =
    PASS_THEMES.find((t) => t.id === style.themeId) ??
    themes.find((t) => t.id === draft.themeId) ??
    themes[0];
  const dirty = JSON.stringify(style) !== JSON.stringify(passStyle ?? {});

  const save = async () => {
    setBusy(true);
    try {
      // Only set keys are stored; an empty look follows the invitation.
      const clean = Object.fromEntries(
        Object.entries({
          ...style,
          mode: style.themeId ? theme.mode : undefined,
          note: style.note?.trim() || undefined,
        }).filter(([, v]) => v !== undefined && v !== ""),
      ) as PassStyle;
      await updateEvent(eventId, { passStyle: Object.keys(clean).length ? clean : null });
      toast.success("Ticket look saved.");
      onSaved();
    } catch (cause) {
      toast.error(describeError(cause, "We couldn’t save the ticket look."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <SectionHeader
        align="start"
        eyebrow="Design"
        title="Ticket look"
        description="How tickets look for buyers, on guest passes and on the door list."
      />

      {/* Live preview, painted in the chosen theme. */}
      <div
        className="ev mt-5 rounded-panel p-4"
        data-mode={theme.mode}
        style={themeStyle(theme)}
      >
        <TicketCard
          eventName={draft.title || "Your event"}
          typeName="Regular"
          holderName="Ada Obi"
          reference="7K2Q-4M3X"
          status="Valid"
          image={draft.image || null}
          style={style}
        />
      </div>

      <fieldset disabled={readOnly || busy} className="mt-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Theme"
            value={style.themeId ?? ""}
            onChange={(e) => set("themeId", e.target.value || undefined)}
          >
            <option value="">Match invitation</option>
            {PASS_THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            label="Font"
            value={style.fontId ?? ""}
            onChange={(e) => set("fontId", e.target.value || undefined)}
          >
            <option value="">Default</option>
            {fonts.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <p className="text-sm font-semibold">Accent colour</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Chip selected={!style.accent} onClick={() => set("accent", undefined)}>
              None
            </Chip>
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Accent ${c}`}
                aria-pressed={style.accent === c}
                onClick={() => set("accent", c)}
                className={`size-8 rounded-full border-2 ${style.accent === c ? "border-foreground" : "border-transparent"}`}
                style={{ background: c }}
              />
            ))}
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="color"
                value={style.accent ?? "#111111"}
                onChange={(e) => set("accent", e.target.value)}
                className="size-8 cursor-pointer rounded-full border border-border bg-transparent"
              />
              Custom
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div>
            <p className="text-sm font-semibold">Layout</p>
            <div className="mt-2 flex gap-2">
              <Chip selected={style.layout !== "stub"} onClick={() => set("layout", undefined)}>
                Classic
              </Chip>
              <Chip selected={style.layout === "stub"} onClick={() => set("layout", "stub")}>
                Tear-off stub
              </Chip>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">Event image</p>
            <div className="mt-2 flex gap-2">
              <Chip selected={style.poster !== "show"} onClick={() => set("poster", undefined)}>
                Hide
              </Chip>
              <Chip selected={style.poster === "show"} onClick={() => set("poster", "show")}>
                Show
              </Chip>
            </div>
          </div>
        </div>

        <Input
          label="Note on every ticket (optional)"
          placeholder="e.g. Dress code: all white · Gates open 6 PM"
          maxLength={NOTE_MAX}
          value={style.note ?? ""}
          onChange={(e) => set("note", e.target.value)}
          hint={`${(style.note ?? "").length}/${NOTE_MAX}`}
        />

        {!readOnly && (
          <div className="flex gap-2">
            <Button disabled={!dirty || busy} onClick={() => void save()}>
              {busy ? "Saving…" : "Save ticket look"}
            </Button>
            {dirty && (
              <Button variant="ghost" onClick={() => setStyle(passStyle ?? {})}>
                Reset
              </Button>
            )}
          </div>
        )}
      </fieldset>
    </Panel>
  );
}
