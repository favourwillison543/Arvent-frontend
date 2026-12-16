import { themes } from "@/components/create-event/themes";
import { posters } from "@/components/create-event/posters";
import type { PassStyle } from "@/lib/types/event";

type Rgb = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;
const fromHex = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const strength = (c: Rgb) => Math.max(...c) - Math.min(...c);
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;

const light = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const INK_DARK = "#1d1813";
export const INK_LIGHT = "#fffaf1";

/** A theme's strongest colour: its brightest glow, or its base tone. */
function themeColour(themeId: string | undefined): Rgb {
  const theme = themes.find((t) => t.id === themeId) ?? themes[0];
  const found = [...theme.image.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].map(
    (m) => [+m[1], +m[2], +m[3]] as Rgb,
  );
  const best = [fromHex(theme.color), ...found].sort((a, b) => strength(b) - strength(a))[0];
  // A grey theme has no colour to borrow: the ticket is its ink instead.
  if (strength(best) < 40) return fromHex(theme.mode === "dark" ? "#efe9df" : "#2a2622");
  return best;
}

/** The poster the invitation shows, unless the host uploaded a picture. */
export const posterFor = (id: string | undefined) => posters.find((p) => p.id === id) ?? posters[0];

/**
 * The organiser's accent first, then the ticket theme they picked, then the
 * invitation's own poster, then its theme.
 */
function paperColour(style: PassStyle | null | undefined, themeId?: string, posterId?: string): Rgb {
  if (style?.accent && HEX.test(style.accent)) return fromHex(style.accent);
  if (style?.themeId) return themeColour(style.themeId);
  const { accent } = posterFor(posterId);
  if (posterId && HEX.test(accent) && strength(fromHex(accent)) >= 40) return fromHex(accent);
  return themeColour(themeId);
}

/** The ticket's paper, the tint of its waves, and an ink that reads on both. */
export function ticketPaint(style: PassStyle | null | undefined, themeId?: string, posterId?: string) {
  const base = paperColour(style, themeId, posterId);
  // Whichever ink stands out more against the paper.
  const l = light(base);
  const darkInk = (l + 0.05) / (light(fromHex(INK_DARK)) + 0.05);
  const lightInk = (light(fromHex(INK_LIGHT)) + 0.05) / (l + 0.05);
  const ink = darkInk > lightInk ? INK_DARK : INK_LIGHT;
  return {
    paper: toHex(base),
    // Away from the ink, so the waves never make the words harder to read.
    wave: toHex(mix(base, ink === INK_DARK ? [255, 255, 255] : [0, 0, 0], 0.16)),
    ink,
  };
}

export type TicketPaint = ReturnType<typeof ticketPaint>;

/** The printed pattern, on a 1600 × 620 sheet. */
export const WAVES =
  "M0 90C180 10 300 190 520 120S860 -30 1080 70s300 110 520 10V0H0z" +
  "M0 330c210-110 330 70 560 10s330-170 560-70 280 120 480 30v90c-200 90-270 60-480-30s-330 10-560 70-350-120-560-10z" +
  "M0 620V540c200-90 340 50 540 0s360-120 560-40 300 90 500 10v110z";
