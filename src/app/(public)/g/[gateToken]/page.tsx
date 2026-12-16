import type { Metadata } from "next";

import { GatePage } from "@/components/gate/GatePage";

/** The address holds the door code, so it stays out of search and referrers. */
export const metadata: Metadata = {
  title: { absolute: "Door check-in | Arvent" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <GatePage />;
}
