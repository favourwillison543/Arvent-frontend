import type { Metadata } from "next";

import { EmailPreferencesPage } from "@/components/guest-pass/EmailPreferencesPage";

/**
 * `/email-preferences#token=agp_…` — the "Manage email preferences" link at the
 * foot of every guest email. The token is the guest's own, so the page is kept
 * out of search and referrers.
 */
export const metadata: Metadata = {
  title: { absolute: "Email preferences | Arvent" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <EmailPreferencesPage />;
}
