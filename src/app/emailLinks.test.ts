import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The API writes these addresses into emails and payment returns. Renaming or
 * removing one of these pages breaks messages that were already sent.
 */
const LINKED_PAGES = [
  "(public)/pass",
  "(public)/email-preferences",
  "(public)/reconfirm",
  "(public)/orders/[ref]",
  "(public)/orders/[ref]/complete",
  "(public)/e/[slug]",
  "(moments)/m/[id]",
  "reset-password",
  "(workspace)/(app)/settings",
  "(workspace)/(app)/settings/plan",
  "(workspace)/events/[id]/usage/complete",
];

describe("pages the API links to", () => {
  it.each(LINKED_PAGES)("%s exists", (page) => {
    expect(existsSync(join(__dirname, page, "page.tsx"))).toBe(true);
  });
});
