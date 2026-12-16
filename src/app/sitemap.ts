import type { MetadataRoute } from "next";

import { sitePath } from "@/lib/site";

/** The pages anyone can open. Events are left out: the host decides who finds them. */
const PAGES = ["/", "/discover", "/moments", "/plans", "/contact", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: sitePath(path) }));
}
