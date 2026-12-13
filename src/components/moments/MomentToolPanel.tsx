"use client";

import DesignerArtwork from "@/components/create-event/DesignerArtwork";
import { effects } from "@/components/create-event/effects";
import { fonts, themeStyle, themes } from "@/components/create-event/themes";
import type { MomentFormValues } from "@/lib/validation/moment";

import type { MomentStyle } from "./data";
import { OptionCard, SwatchButton } from "./MomentControls";

export type ToolPanel = "theme" | "font" | "effect" | "card";

const cardStyles: { id: MomentStyle; name: string; hint: string }[] = [
  { id: "editorial", name: "Envelope", hint: "A card tucked in an envelope" },
  { id: "photo", name: "Big photo", hint: "Larger, standing straight" },
  { id: "minimal", name: "Flat", hint: "Just the card" },
];

type Look = Pick<MomentFormValues, "themeId" | "fontId" | "effectId" | "style">;

/** The editor's floating panel for the card's look. Outside clicks and Esc close it. */
export default function MomentToolPanel({
  panel,
  look,
  onPick,
  onClose,
}: {
  panel: ToolPanel;
  look: Look;
  onPick: <K extends keyof Look>(key: K, value: Look[K]) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-30" aria-hidden onClick={onClose} />
      <div
        role="dialog"
        aria-label={panel}
        className="ev-panel fixed inset-x-3 bottom-24 z-40 max-h-[60vh] overflow-y-auto p-5 lg:inset-x-auto lg:bottom-auto lg:right-28 lg:top-24 lg:max-h-[75vh] lg:w-88"
      >
        {panel === "theme" && (
          <>
            <h3 className="font-display text-lg font-bold">Theme</h3>
            <div className="mt-4 grid grid-cols-5 gap-3">
              {themes.map((t) => (
                <SwatchButton
                  key={t.id}
                  label={t.name}
                  on={look.themeId === t.id}
                  onClick={() => onPick("themeId", t.id)}
                  style={{ ...themeStyle(t), borderColor: "var(--line)" }}
                />
              ))}
            </div>
          </>
        )}

        {panel === "font" && (
          <>
            <h3 className="font-display text-lg font-bold">Font</h3>
            <div className="mt-4 grid gap-2">
              {fonts.map((f) => (
                <OptionCard key={f.id} on={look.fontId === f.id} onClick={() => onPick("fontId", f.id)} className={`text-xl ${f.className}`}>
                  {f.name}
                </OptionCard>
              ))}
            </div>
          </>
        )}

        {panel === "effect" && (
          <>
            <h3 className="font-display text-lg font-bold">Effect</h3>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {effects.map((e) => (
                <OptionCard
                  key={e.id}
                  on={look.effectId === e.id}
                  onClick={() => onPick("effectId", e.id)}
                  className="ev-sel flex flex-col items-center justify-center gap-2 py-4 text-center text-xs font-semibold"
                >
                  {e.motion ? (
                    <span className="block size-7">
                      <DesignerArtwork name={e.icon} className="size-full" />
                    </span>
                  ) : (
                    <span className="block h-7" />
                  )}
                  {e.name}
                </OptionCard>
              ))}
            </div>
          </>
        )}

        {panel === "card" && (
          <>
            <h3 className="font-display text-lg font-bold">Card</h3>
            <div className="mt-4 grid gap-2">
              {cardStyles.map((s) => (
                <OptionCard key={s.id} on={look.style === s.id} onClick={() => onPick("style", s.id)}>
                  <p className="text-sm font-semibold">{s.name}</p>
                  <p className="ev-muted text-xs">{s.hint}</p>
                </OptionCard>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
