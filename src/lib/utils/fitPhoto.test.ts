import { afterEach, describe, expect, it, vi } from "vitest";

import { fitPhoto, PhotoNotReadable } from "./fitPhoto";

const MB = 1024 * 1024;
const photo = (size: number, type = "image/jpeg", name = "IMG_1.HEIC") => new File([new Uint8Array(size)], name, { type });

/** A browser that encodes every drawing to `bytesPerPixel * quality`. */
function browser(bytesPerPixel: number) {
  const drawn: { width: number; height: number }[] = [];
  vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 4000, height: 3000, close: vi.fn() })));
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }),
      toBlob(done: (blob: Blob) => void, type: string, quality: number) {
        drawn.push({ width: this.width, height: this.height });
        done(new Blob([new Uint8Array(Math.round(this.width * this.height * bytesPerPixel * quality))], { type }));
      },
    }),
  });
  return drawn;
}

afterEach(() => vi.unstubAllGlobals());

describe("fitPhoto", () => {
  it("leaves a photo that already fits exactly as it is", async () => {
    const small = photo(2 * MB);
    await expect(fitPhoto(small, 2 * MB)).resolves.toBe(small);
  });

  it("redraws a big phone photo under the limit, keeping its shape", async () => {
    const drawn = browser(0.3);
    const out = await fitPhoto(photo(8 * MB), 2 * MB);

    expect(out.size).toBeLessThanOrEqual(2 * MB);
    expect(out.type).toBe("image/jpeg");
    expect(out.name).toBe("IMG_1.jpg");
    expect(drawn).toEqual([{ width: 2560, height: 1920 }]);
  });

  it("goes smaller until it fits", async () => {
    const drawn = browser(0.8);
    expect((await fitPhoto(photo(12 * MB), 2 * MB)).size).toBeLessThanOrEqual(2 * MB);
    expect(drawn.length).toBeGreaterThan(1);
  });

  it("turns a small HEIC into a JPEG, because the API does not take HEIC", async () => {
    browser(0.1);
    expect((await fitPhoto(photo(MB, "image/heic"), 2 * MB)).type).toBe("image/jpeg");
  });

  it("says so when the browser cannot open the file", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("no decoder")));
    await expect(fitPhoto(photo(MB, "image/heic"), 2 * MB)).rejects.toBeInstanceOf(PhotoNotReadable);
  });
});
