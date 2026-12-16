/*
 * A small QR encoder for ticket references: version 1 (21 × 21), error level M,
 * letters and digits, up to 20 characters. That is all a ticket needs, so there
 * is no package to install. The code holds the reference and nothing else.
 */

const SIZE = 21;
const DATA = 16;
const EC = 10;
const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
/** Level M with mask 0, already error-corrected and masked as the standard asks. */
const FORMAT = 0b101010000010010;

/** Multiplication in GF(256) with the QR polynomial. */
function times(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

/** The 16 data bytes followed by their 10 error-correction bytes. */
export function codewords(text: string): number[] | null {
  if (!text || text.length > 20 || [...text].some((c) => !CHARS.includes(c))) return null;

  let bits = "0010" + text.length.toString(2).padStart(9, "0");
  for (let i = 0; i < text.length; i += 2) {
    const first = CHARS.indexOf(text[i]);
    bits +=
      i + 1 < text.length
        ? (first * 45 + CHARS.indexOf(text[i + 1])).toString(2).padStart(11, "0")
        : first.toString(2).padStart(6, "0");
  }
  bits += "0".repeat(Math.min(4, DATA * 8 - bits.length));
  bits += "0".repeat((8 - (bits.length % 8)) % 8);
  const data = bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2));
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad);

  const divisor = [...Array<number>(EC - 1).fill(0), 1];
  for (let i = 0, root = 1; i < EC; i++, root = times(root, 2)) {
    for (let j = 0; j < EC; j++) divisor[j] = times(divisor[j], root) ^ (divisor[j + 1] ?? 0);
  }
  const rest = Array<number>(EC).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((d, i) => (rest[i] ^= times(d, factor)));
  }
  return [...data, ...rest];
}

/** Rows of dark (true) and light squares, or null for text it can't hold. */
export function qrMatrix(text: string): boolean[][] | null {
  const words = codewords(text);
  if (!words) return null;

  const dark = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const fixed = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const set = (x: number, y: number, on: boolean) => {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    dark[y][x] = on;
    fixed[y][x] = true;
  };

  for (let i = 0; i < SIZE; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
    }
  }

  const bit = (i: number) => ((FORMAT >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, bit(i));
  set(8, SIZE - 8, true);

  let i = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < SIZE; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? SIZE - 1 - step : step;
        if (fixed[y][x]) continue;
        const on = i < words.length * 8 && ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
        dark[y][x] = on !== ((x + y) % 2 === 0);
        i++;
      }
    }
  }
  return dark;
}

/** The dark squares as one SVG path on a 21 × 21 grid. Also drawn on the download. */
export function qrPath(text: string): string | null {
  const rows = qrMatrix(text);
  if (!rows) return null;
  return rows.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ""))).join("");
}
