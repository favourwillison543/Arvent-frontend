import { Suspense } from "react";

import { AuthRoute } from "@/components/auth/AuthRoute";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export const metadata = { title: "Reset password · Arvent" };

/** An address for the reset card of the sign-in modal (the emailed reset link lands here). */
export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen className="organizer-workspace" />}>
      <AuthRoute mode="reset" />
    </Suspense>
  );
}
