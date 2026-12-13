import { Suspense } from "react";
import type { Metadata } from "next";

import MomentEditor from "@/components/moments/MomentEditor";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export const metadata: Metadata = {
  title: { absolute: "Edit Moment | Arvent" },
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<LoadingScreen />}>
      <MomentEditor momentId={id} />
    </Suspense>
  );
}
