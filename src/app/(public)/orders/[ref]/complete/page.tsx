import type { Metadata } from "next";

import OrderPage from "@/components/tickets/OrderPage";

export const metadata: Metadata = {
  title: { absolute: "Your tickets | Arvent" },
  robots: { index: false },
};

export default function Page() {
  return <OrderPage completing />;
}
