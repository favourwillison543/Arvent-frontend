import type { Metadata } from "next";

import PurchaseComplete from "@/components/usage/PurchaseComplete";

export const metadata: Metadata = {
  title: { absolute: "Payment | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return <PurchaseComplete />;
}
