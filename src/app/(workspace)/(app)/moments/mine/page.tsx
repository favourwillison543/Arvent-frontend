import type { Metadata } from "next";
import { Suspense } from "react";

import MomentsLibrary from "@/components/moments/MomentsLibrary";

export const metadata: Metadata = {
  title: { absolute: "Your Moments | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <MomentsLibrary />
    </Suspense>
  );
}
