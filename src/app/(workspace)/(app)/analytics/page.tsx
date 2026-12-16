import type { Metadata } from "next";

import CrossEventAnalyticsPage from "@/components/analytics/CrossEventAnalyticsPage";

export const metadata: Metadata = {
  title: { absolute: "Cross-event Analytics | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return <CrossEventAnalyticsPage />;
}
