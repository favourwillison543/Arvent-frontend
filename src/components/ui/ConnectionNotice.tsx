"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOffline } from "next/offline";

import {
  checkConnection,
  getConnection,
  subscribeToConnection,
} from "@/lib/http/connection";

/**
 * A small line at the top while Arvent cannot be reached. It never takes a
 * click, so nothing under it is blocked, and the page stays as it was.
 */
export function ConnectionNotice() {
  const queryClient = useQueryClient();
  const connection = useSyncExternalStore(subscribeToConnection, getConnection, () => "online");

  // Next holds an in-app navigation that could not be sent; say why it waits.
  const navigationHeld = useOffline();
  useEffect(() => {
    if (navigationHeld) void checkConnection();
  }, [navigationHeld]);

  // Back again: refresh what failed or went stale, without repeating a request in flight.
  useEffect(() => {
    if (connection !== "restored") return;
    void queryClient.refetchQueries(
      { type: "active", predicate: (query) => query.state.status === "error" || query.isStale() },
      { cancelRefetch: false },
    );
  }, [connection, queryClient]);

  if (connection === "online") return null;

  const loaded = queryClient.getQueryCache().getAll().some((query) => query.state.data != null);
  const text =
    connection === "restored"
      ? "Connection restored."
      : `${connection === "offline" ? "You’re offline." : "We can’t reach Arvent right now."} ${
          loaded ? "Showing previously loaded information." : "We’ll keep trying."
        }`;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      <p
        role="status"
        data-connection={connection}
        className="rounded-full border border-background/20 bg-foreground px-4 py-2 text-center text-xs font-semibold text-background shadow-lg sm:text-sm"
      >
        {text}
      </p>
    </div>
  );
}
