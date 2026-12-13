import type { Metadata } from "next";

import AdminPage from "@/components/admin/AdminPage";

export const metadata: Metadata = {
  title: { absolute: "Arvent" },
  robots: { index: false, follow: false },
};

/**
 * The operations console. The path segment is a secret the API hands only to
 * admins (ADMIN_CONSOLE_KEY); any other key shows "Page not found". The API's
 * own admin check is what actually protects the data.
 */
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <AdminPage consoleKey={key} />;
}
