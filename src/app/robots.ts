import type { MetadataRoute } from "next";

import { sitePath } from "@/lib/site";

/**
 * Only the addresses that answer with data are closed here. Private pages carry
 * their own `noindex` instead: a crawler has to be let in to see it.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/backend/", "/auth/", "/public/"] },
    sitemap: sitePath("/sitemap.xml"),
  };
}
