import { qrPath } from "./qr";
import { INK_DARK, WAVES, type TicketPaint } from "./ticketPaint";

const W = 1600;
const H = 620;
const STUB = 1180;
const ART_WIDTH = 420;

export type TicketText = {
  eventName: string;
  typeName: string;
  holderName: string;
  reference: string;
  when?: string;
  where?: string;
  price?: string;
  note?: string;
  /** Under the code: "Admit one", or how many a guest pass lets in. */
  admit: string;
  numberLabel: string;
};

/** Words split over at most `max` lines; the last one is cut with an ellipsis. */
export function wrap(text: string, max: number, fits: (line: string) => boolean): { lines: string[]; cut: boolean } {
  const cutToFit = (line: string) => {
    let short = line;
    while (short.length > 1 && !fits(`${short}…`)) short = short.slice(0, -1).trimEnd();
    return `${short}…`;
  };
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  while (words.length) {
    let line = words.shift()!;
    while (words.length && fits(`${line} ${words[0]}`)) line += ` ${words.shift()}`;
    if (!fits(line)) return { lines: [...lines, cutToFit(line)], cut: true };
    if (lines.length === max - 1 && words.length) return { lines: [...lines, cutToFit(`${line} ${words[0]}`)], cut: true };
    lines.push(line);
  }
  return { lines, cut: false };
}

/** Fetched rather than read off the page: a picture from another host would lock the canvas. */
async function loadArt(url: string): Promise<ImageBitmap | null> {
  try {
    const response = await fetch(url, { mode: "cors", cache: "reload", credentials: "omit" });
    return response.ok ? await createImageBitmap(await response.blob()) : null;
  } catch {
    return null;
  }
}

/** The poster's drawing, copied off the ticket on the screen. */
async function drawnArt(drawing: SVGSVGElement): Promise<HTMLImageElement | null> {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(ART_WIDTH));
  copy.setAttribute("height", String(H));
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return picture.decode().then(
    () => picture,
    () => null,
  );
}

/**
 * One ticket as a PNG: the same paper, font, picture and code as on the screen,
 * always in the wide shape. The picture is left out if its host won't share it.
 */
export async function ticketPng({
  text,
  paint,
  image,
  drawing,
  fonts,
}: {
  text: TicketText;
  paint: TicketPaint;
  image: string | null;
  drawing: SVGSVGElement | null;
  fonts: { title: { family: string; style: string; weight: string }; body: string };
}): Promise<Blob> {
  const { title } = fonts;
  const titleFont = (px: number) => `${title.style} ${title.weight} ${px}px ${title.family}`;
  const body = (px: number, weight = 600) => `${weight} ${px}px ${fonts.body}`;
  const [art] = await Promise.all([
    image ? loadArt(image) : drawing ? drawnArt(drawing) : null,
    document.fonts.load(titleFont(80), text.eventName).catch(() => []),
    document.fonts.load(body(30), text.holderName).catch(() => []),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("This browser can’t draw the ticket.");

  c.beginPath();
  c.roundRect(0, 0, W, H, 36);
  c.clip();
  c.fillStyle = paint.paper;
  c.fillRect(0, 0, W, H);
  c.fillStyle = paint.wave;
  c.fill(new Path2D(WAVES));

  let left = 72;
  if (art) {
    const width = ART_WIDTH;
    const scale = Math.max(width / art.width, H / art.height);
    const [sw, sh] = [width / scale, H / scale];
    c.drawImage(art, (art.width - sw) / 2, (art.height - sh) / 2, sw, sh, 0, 0, width, H);
    left = width + 56;
  }
  const room = STUB - 56 - left;
  const line = (value: string, y: number, font: string, x = left, width = room) => {
    c.font = font;
    c.fillText(wrap(value, 1, (s) => c.measureText(s).width <= width).lines[0] ?? "", x, y);
  };
  const small = (value: string, x: number, y: number, width: number) => {
    c.globalAlpha = 0.75;
    line(value.toUpperCase(), y, body(20, 700), x, width);
    c.globalAlpha = 1;
  };

  c.fillStyle = paint.ink;
  c.textBaseline = "alphabetic";
  const priceRoom = text.price ? 190 : 0;
  small(text.typeName, left, 84, room - priceRoom);
  if (text.price) {
    c.textAlign = "right";
    line(text.price, 90, body(36, 800), left + room, 180);
    c.textAlign = "left";
  }

  let size = 92;
  let name = { lines: [text.eventName], cut: false };
  for (; size >= 52; size -= 8) {
    c.font = titleFont(size);
    name = wrap(text.eventName, 2, (s) => c.measureText(s).width <= room);
    if (!name.cut) break;
  }
  size = Math.max(size, 52);
  let y = 110 + size;
  c.font = titleFont(size);
  for (const part of name.lines) {
    c.fillText(part, left, y);
    y += size * 1.04;
  }
  y += 8;
  if (text.when) {
    line(text.when, y, body(30, 700));
    y += 42;
  }
  if (text.where) line(text.where, y, body(26, 500));

  const boxTop = text.note ? 440 : 470;
  c.globalAlpha = 0.45;
  c.strokeStyle = paint.ink;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(left, boxTop, room, 100, 14);
  c.stroke();
  c.globalAlpha = 1;
  small("Admit", left + 26, boxTop + 38, room - 52);
  line(text.holderName, boxTop + 78, body(32, 700), left + 26, room - 52);
  if (text.note) line(text.note, 582, body(22, 600));

  // The stub: a white plate, so the code scans whatever the theme's colours are.
  const centre = (STUB + W) / 2;
  const plate = 300;
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.roundRect(centre - plate / 2, 60, plate, 356, 22);
  c.fill();
  const code = qrPath(text.reference);
  c.fillStyle = INK_DARK;
  if (code) {
    const cell = 12;
    c.save();
    c.translate(centre - (21 * cell) / 2, 84);
    c.scale(cell, cell);
    c.fill(new Path2D(code));
    c.restore();
  }
  c.textAlign = "center";
  c.font = body(28, 800);
  c.fillText(text.admit.toUpperCase(), centre, 392);
  c.fillStyle = paint.ink;
  c.font = body(20, 700);
  c.fillText(text.numberLabel.toUpperCase(), centre, 476);
  c.font = "700 34px ui-monospace, Consolas, monospace";
  c.fillText(text.reference, centre, 520);

  // The tear line and its notches are real holes.
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  for (const notch of [0, H]) {
    c.moveTo(STUB + 26, notch);
    c.arc(STUB, notch, 26, 0, Math.PI * 2);
  }
  for (let dot = 52; dot < H - 40; dot += 24) {
    c.moveTo(STUB + 5, dot);
    c.arc(STUB, dot, 5, 0, Math.PI * 2);
  }
  c.fill();

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The ticket image was empty."))), "image/png"),
  );
}
