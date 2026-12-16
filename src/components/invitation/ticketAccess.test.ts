import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import InvitationMemories from "./InvitationMemories";
import { PassRecoveryDialog } from "./PassRecoveryDialog";
import { EVENT_FULL } from "./RsvpPanel";

const dialog = (kind?: "pass" | "ticket") =>
  renderToStaticMarkup(
    createElement(PassRecoveryDialog, { kind, slug: "owambe", open: true, onClose: () => {}, onRecovered: () => {} }),
  );

describe("guest access dialog", () => {
  it("asks ticket holders for a ticket or order reference, and nothing else", () => {
    const html = dialog("ticket");
    expect(html).toContain("Access as a guest");
    expect(html).toContain("Ticket or order reference");
    expect(html.match(/<input/g)).toHaveLength(1);
  });

  it("takes ticket and order references as they are printed, and refuses something too short", () => {
    const pattern = new RegExp(`^(?:${/pattern="([^"]+)"/.exec(dialog("ticket"))![1]})$`, "v");
    for (const ok of ["7K2P9-XQ4M3", "7k2p9xq4m3", "AO-7K2P9-XQ4M3"]) expect(pattern.test(ok)).toBe(true);
    for (const no of ["", "7K2P9", "7K2P9_XQ4M3"]) expect(pattern.test(no)).toBe(false);
  });

  it("leaves the guest pass version as it was", () => {
    const html = dialog();
    expect(html).toContain("Access my guest pass");
    expect(html).toContain("K7M2-P9QX");
  });
});

describe("the locked album", () => {
  const card = (onTicketAccess?: () => void) =>
    renderToStaticMarkup(
      createElement(InvitationMemories, {
        slug: "owambe", title: "Owambe", enabled: true, verificationRequired: true, photos: [], onTicketAccess,
        onRsvp: onTicketAccess ? undefined : () => {},
      }),
    );

  it("offers ticket access on a paid event and RSVP on a free one", () => {
    expect(card(() => {})).toContain("Access as a guest");
    expect(card()).toContain("RSVP");
    expect(card()).not.toContain("Access as a guest");
  });
});

it("uses the agreed words when an event is full", () => {
  expect(EVENT_FULL).toBe("This event has reached its guest capacity. RSVPs are now closed.");
});
