"use client";

import { usePathname } from "next/navigation";

import { useAuth } from "@/hooks/useAuth";

import { NotificationBell } from "./NotificationBell";

/**
 * A slim bar fixed to the top of every signed-in page, so notifications are
 * one tap away wherever the rail takes you. Nothing for guests.
 */
export default function AppHeader() {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();
  // The door screen is a focused, full-screen tool with its own header.
  if (!isAuthenticated || pathname.endsWith("/gate")) return null;

  return (
    <header className="app-header sticky top-0 z-30 flex h-14 items-center justify-end gap-2 border-b border-border bg-dashboard/70 px-4 backdrop-blur-xl sm:px-6">
      <NotificationBell />
    </header>
  );
}
