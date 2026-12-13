"use client";

import { useEffect, useRef } from "react";

import { http } from "@/lib/http/client";

const KEY = "arvent_vid";

/** A random id for this browser, so repeat visits count once a day (§15.1). Not a person, not a session. */
function visitorId() {
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, "");
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID().replace(/-/g, "");
  }
}

/**
 * Counts one view of an invitation for the organiser's analytics. Fires once
 * per page, only once the event has loaded, and never for its own organiser.
 * Failures are ignored: a view is never worth an error.
 */
export function usePageView(slug: string, ready: boolean, isOwner: boolean) {
  const sent = useRef("");
  useEffect(() => {
    if (!ready || isOwner || !slug || sent.current === slug) return;
    sent.current = slug;
    void http.post(`/public/events/${slug}/views`, { visitorId: visitorId() }).catch(() => undefined);
  }, [slug, ready, isOwner]);
}
