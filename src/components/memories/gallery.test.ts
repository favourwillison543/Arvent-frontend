import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { MemoryLayout, MemoryStyle } from "@/lib/types/memory";

import { MemoryGallery } from "./MemoryGallery";
import { toGalleryPhoto, toGalleryStyle } from "./toGalleryPhoto";

const photo = {
  id: "p1",
  eventId: "e1",
  url: "https://cdn.example/p1.jpg",
  thumbnailUrl: "https://cdn.example/p1-thumb.jpg",
  fileName: "dance.jpg",
  sizeBytes: 100,
  uploadedBy: "Ada",
  createdAt: "2026-12-01T10:00:00.000Z",
};

const draw = (style: MemoryStyle | null) =>
  renderToStaticMarkup(
    createElement(MemoryGallery, {
      eventName: "Owambe",
      mode: "guest",
      canContribute: true,
      photos: [toGalleryPhoto(photo)],
      style: toGalleryStyle(style),
    }),
  );

describe("the gallery's look", () => {
  it("is the standard grid under the event's name without a look", () => {
    const html = draw(null);
    expect(html).toContain("Owambe");
    expect(html).toContain("columns-2");
  });

  it("shows the host's title, message and opening photo", () => {
    const html = draw({ layout: "grid", title: "Our day", message: "Thank you all", openingPhoto: photo });
    expect(html).toContain("Our day");
    expect(html).toContain("Thank you all");
    expect(html.split("p1.jpg").length - 1).toBeGreaterThan(1);
  });

  it("keeps every photo and who shared it in each layout", () => {
    for (const layout of ["grid", "prints", "film"] as MemoryLayout[]) {
      const html = draw({ layout, title: null, message: null, openingPhoto: null });
      expect(html).toContain("View dance.jpg");
      expect(html).toContain("Ada");
      expect(html.includes("columns-2")).toBe(layout === "grid");
    }
  });
});
