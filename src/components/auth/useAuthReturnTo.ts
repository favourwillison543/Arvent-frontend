"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { safeReturnTo } from "@/lib/utils/returnTo";

export const RETURN_TO_STORAGE_KEY = "arvent:auth-return-to";
const RETURN_TO_TTL_MS = 10 * 60 * 1000;

const subscribeToNothing = () => () => {};
/** False on the server and during hydration, true once the browser owns the tree. */
function useIsHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/** Where to land after signing in: the `returnTo` query, else a recent stored intent. */
function readReturnTo(queryDestination: string | null) {
  if (queryDestination) return safeReturnTo(queryDestination);
  if (typeof window === "undefined") return "/home";

  try {
    const storedValue = sessionStorage.getItem(RETURN_TO_STORAGE_KEY);
    const stored = storedValue
      ? (JSON.parse(storedValue) as { path?: string; expiresAt?: number })
      : null;
    if (stored?.expiresAt && stored.expiresAt > Date.now()) {
      return safeReturnTo(stored.path);
    }
  } catch {
    return "/home";
  }

  return "/home";
}

/**
 * Where to land after signing in, remembered for ten minutes so sign-up then
 * log-in still ends on the page that asked. `ready` is false until hydration.
 */
export function useAuthReturnTo(
  queryDestination: string | null,
  fallback?: string,
) {
  const [returnTo] = useState(() =>
    readReturnTo(queryDestination ?? fallback ?? null),
  );
  const returnToReady = useIsHydrated();

  useEffect(() => {
    if (!returnToReady) return;

    try {
      sessionStorage.setItem(
        RETURN_TO_STORAGE_KEY,
        JSON.stringify({
          path: returnTo,
          expiresAt: Date.now() + RETURN_TO_TTL_MS,
        }),
      );
    } catch {}

    if (!queryDestination) return;

    // Drop the one-shot `returnTo` param so a refresh doesn't replay it.
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("returnTo");
    window.history.replaceState(
      null,
      "",
      `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`,
    );
  }, [returnTo, returnToReady, queryDestination]);

  return { returnTo, returnToReady };
}
