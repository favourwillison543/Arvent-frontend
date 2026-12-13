import { Suspense } from "react";

import { AuthRoute } from "@/components/auth/AuthRoute";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export const metadata = { title: "Forgot password · Arvent" };

/** An address for the forgot card of the sign-in modal. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen className="organizer-workspace" />}>
      <AuthRoute mode="forgot" />
    </Suspense>
  );
}
