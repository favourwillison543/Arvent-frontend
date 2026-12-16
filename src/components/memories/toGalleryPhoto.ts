import type { MemoryPhoto, MemoryStyle } from "@/lib/types/memory";

/** An API photo in the gallery component's own words. */
export const toGalleryPhoto = (photo: MemoryPhoto) => ({
  id: photo.id,
  src: photo.url,
  name: photo.fileName,
  size: photo.sizeBytes,
  uploadedBy: photo.uploadedBy,
});

/** The host's look, ready for the gallery; `null` keeps the standard one. */
export const toGalleryStyle = (style: MemoryStyle | null) =>
  style && { ...style, openingPhoto: style.openingPhoto && toGalleryPhoto(style.openingPhoto) };
