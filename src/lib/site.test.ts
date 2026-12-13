import { describe, expect, it } from "vitest";

import { SITE_URL, siteLink, sitePathOf } from "./site";

/*
 * The API builds a guest's `manageUrl` and an event's `shareUrl` from its own
 * `APP_URL`. When that still says `http://localhost:3000` — the live deploy does
 * — the link the app hands a guest opens on the developer's machine and nowhere
 * else. These pin the rule: keep the path, drop the host.
 */

const LIVE_BAD_LINK = "http://localhost:3000/e/singing-party-nm8m843nez?g=ag_7f3";
const LIVE_PATH = "/e/singing-party-nm8m843nez?g=ag_7f3";

describe("sitePathOf", () => {
  it("drops the host the API named", () => {
    expect(sitePathOf(LIVE_BAD_LINK)).toBe(LIVE_PATH);
  });

  it("drops a foreign host just the same", () => {
    expect(sitePathOf("https://arvent-api.onrender.com/pass/abc123")).toBe(
      "/pass/abc123",
    );
  });

  it("keeps the fragment, where a guest pass token lives", () => {
    expect(sitePathOf("http://localhost:3000/pass#token=abc123")).toBe(
      "/pass#token=abc123",
    );
  });

  it("leaves a bare fragment alone — it is a token, not an address", () => {
    expect(sitePathOf("#token=abc123")).toBe("#token=abc123");
  });

  it("keeps a path as a path", () => {
    expect(sitePathOf("/e/singing-party?g=ag_7f3")).toBe(
      "/e/singing-party?g=ag_7f3",
    );
  });

  it("has nothing to re-base when there is no link", () => {
    expect(sitePathOf("")).toBe("");
    expect(sitePathOf("   ")).toBe("");
  });
});

describe("siteLink", () => {
  it("moves a loopback link onto the app's own address", () => {
    expect(siteLink(LIVE_BAD_LINK)).toBe(`${SITE_URL}${LIVE_PATH}`);
  });

  it("never returns a link that still says localhost", () => {
    const link = siteLink(LIVE_BAD_LINK);

    expect(link).not.toContain("localhost");
    expect(link.startsWith(SITE_URL)).toBe(true);
  });

  it("addresses a relative link too", () => {
    expect(siteLink("/e/singing-party")).toBe(`${SITE_URL}/e/singing-party`);
  });

  it("has no link to give when the API sent none", () => {
    expect(siteLink("")).toBe("");
  });
});
