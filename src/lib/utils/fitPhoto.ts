/**
 * Makes a chosen photo small enough to upload.
 *
 * Phone photos are often 3-12 MB and the API takes 2 MB, so a big one is redrawn
 * smaller here instead of being refused. 2560 is the longest side the API keeps
 * anyway, so the album loses nothing it would have shown.
 */

/** What the API stores. Anything else (an iPhone's HEIC) is redrawn as JPEG when the browser can open it. */
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/** Largest and sharpest first; the first one that fits is used. */
const STEPS = [
  { side: 2560, quality: 0.86 },
  { side: 2560, quality: 0.76 },
  { side: 2048, quality: 0.76 },
  { side: 1600, quality: 0.7 },
  { side: 1200, quality: 0.6 },
];

export class PhotoNotReadable extends Error {}

function draw(photo: ImageBitmap, side: number, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, side / Math.max(photo.width, photo.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(photo.width * scale));
  canvas.height = Math.max(1, Math.round(photo.height * scale));

  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);

  // JPEG has no transparency: without this, see-through parts turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** The same file when it already fits, otherwise a smaller JPEG of it. */
export async function fitPhoto(file: File, maxBytes: number): Promise<File> {
  if (file.size <= maxBytes && ACCEPTED.includes(file.type)) return file;

  // Applies the photo's own rotation, which the redrawn copy no longer carries.
  const photo = await createImageBitmap(file).catch(() => null);
  if (!photo) throw new PhotoNotReadable(file.name);

  try {
    for (const { side, quality } of STEPS) {
      const blob = await draw(photo, side, quality);
      if (blob && blob.size <= maxBytes) {
        return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
          type: "image/jpeg",
          lastModified: file.lastModified,
        });
      }
    }
  } finally {
    photo.close();
  }

  throw new PhotoNotReadable(file.name);
}
