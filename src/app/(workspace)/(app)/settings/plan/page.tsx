import type { Metadata } from "next";
import { Suspense } from "react";

import PlanPage from "@/components/subscription/PlanPage";

export const metadata: Metadata = {
  title: { absolute: "Your plan | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <PlanPage />
    </Suspense>
  );
}
