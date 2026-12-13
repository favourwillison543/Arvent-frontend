import type { EventDraft } from "@/components/create-event/draft";
import { eventToDraft } from "@/components/create-event/eventToDraft";
import { themes } from "@/components/create-event/themes";
import type { Event, PassStyle } from "@/lib/types/event";

/** The design fields the pass needs; the gate list sends only these. */
export type PassDesign = Partial<Event> & {
  eventColors?: Record<string, string> | null;
  passStyle?: PassStyle | null;
};

/**
 * An invitation draft repainted in the organizer's pass look, when they chose
 * one in event settings. The theme replaces the invitation's own background
 * colour, photo and effect, so the pass reads cleanly at the door. Without a
 * pass look (or with one the catalogue no longer has) the draft is unchanged.
 */
export function withPassStyle(draft: EventDraft, style?: PassStyle | null): EventDraft {
  const custom = style?.themeId;
  if (!custom || !themes.some((theme) => theme.id === custom)) return draft;

  return {
    ...draft,
    themeId: custom,
    effectId: "none",
    background: undefined,
    themeImage: undefined,
  };
}

/** The theme the guest pass and the door list are drawn in. */
export function passDraft(event: PassDesign): EventDraft {
  const base = eventToDraft({ ...event, eventColors: event.eventColors ?? null } as Event);
  return withPassStyle(base, event.passStyle);
}
