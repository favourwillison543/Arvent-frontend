import type { ReactNode } from "react";

/**
 * Arvent's own team, kept apart from the organiser app: no organiser rail,
 * header or tab bar. `organizer-workspace` only supplies the light and dark
 * colour tokens, as on the login page. The console draws its sidebar itself,
 * after the API has confirmed the account (`AdminShell`).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="organizer-workspace min-h-dvh bg-background text-foreground">
      {children}
    </div>
  );
}
