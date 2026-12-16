import { describe, expect, it } from "vitest";

import { codewords, qrMatrix } from "./qr";
import { wrap } from "./ticketImage";
import { INK_DARK, INK_LIGHT, ticketPaint } from "./ticketPaint";

describe("ticket QR code", () => {
  it("encodes the standard's worked example, error correction included", () => {
    expect(codewords("HELLO WORLD")).toEqual([
      32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17,
      196, 35, 39, 119, 235, 215, 231, 226, 93, 23,
    ]);
  });

  it("reads back as the ticket's reference", () => {
    const rows = qrMatrix("7K2P9-XQ4M3")!;
    expect(rows).toHaveLength(21);
    // Read the squares as a scanner does: undo mask 0, two columns at a time, skipping the fixed parts.
    const fixed = (x: number, y: number) =>
      x === 6 || y === 6 || (x < 9 && y < 9) || (x > 12 && y < 9) || (x < 9 && y > 12);
    let bits = "";
    let up = true;
    for (let right = 20; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (let n = 0; n < 21; n++) {
        const y = up ? 20 - n : n;
        for (const x of [right, right - 1]) {
          if (!fixed(x, y)) bits += rows[y][x] !== ((x + y) % 2 === 0) ? "1" : "0";
        }
      }
      up = !up;
    }
    const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
    expect(bits.slice(0, 4)).toBe("0010");
    const length = parseInt(bits.slice(4, 13), 2);
    let text = "";
    for (let at = 13; text.length < length; at += 11) {
      if (length - text.length === 1) text += chars[parseInt(bits.slice(at, at + 6), 2)];
      else {
        const pair = parseInt(bits.slice(at, at + 11), 2);
        text += chars[Math.floor(pair / 45)] + chars[pair % 45];
      }
    }
    expect(text).toBe("7K2P9-XQ4M3");
  });

  it("draws nothing for text it can't hold", () => {
    expect(qrMatrix("lower case")).toBeNull();
    expect(qrMatrix("A".repeat(21))).toBeNull();
  });
});

describe("ticket colours", () => {
  it("follows the theme, and the organiser's accent before it", () => {
    expect(ticketPaint(null, "poster-after-hours").paper).toBe("#7a2cff");
    expect(ticketPaint({ themeId: "ruby" }, "poster-after-hours").paper).toBe("#b83038");
    expect(ticketPaint({ accent: "#f59e0b" }, "ruby").paper).toBe("#f59e0b");
  });

  it("takes the poster's colour when the organiser chose nothing", () => {
    expect(ticketPaint(null, "ruby", "template-chika-poster").paper).toBe("#ff7ab8");
    expect(ticketPaint({ themeId: "ruby" }, undefined, "template-chika-poster").paper).toBe("#b83038");
  });

  it("keeps the words readable on light and dark paper", () => {
    expect(ticketPaint({ accent: "#f59e0b" }, undefined).ink).toBe(INK_DARK);
    expect(ticketPaint({ accent: "#111111" }, undefined).ink).toBe(INK_LIGHT);
  });
});

describe("ticket text", () => {
  const fits = (line: string) => line.length <= 10;
  it("wraps long names and cuts only what can't fit", () => {
    expect(wrap("Funk Soul Music", 2, fits)).toEqual({ lines: ["Funk Soul", "Music"], cut: false });
    expect(wrap("Funk Soul Music Concert Night", 2, fits)).toEqual({ lines: ["Funk Soul", "Music Con…"], cut: true });
    expect(wrap("Supercalifragilistic", 1, fits)).toEqual({ lines: ["Supercali…"], cut: true });
  });
});
