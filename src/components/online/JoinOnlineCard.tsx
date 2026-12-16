"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import Button from "@/components/ui/Button";
import { platformName } from "@/components/create-event/draft";
import type { OnlineAccess } from "@/lib/api/billing";
import { ApiError } from "@/lib/http/errors";
import { describeError } from "@/lib/http/errorMessage";
import { loadError } from "@/lib/http/queryState";

/**
 * The private joining details for an online or hybrid event, drawn in the
 * event's theme. Hidden from anyone the API won't show them to; "not shared
 * yet" says so instead of a link. Joining records online attendance.
 */
export default function JoinOnlineCard({
  queryKey,
  load,
  join,
}: {
  queryKey: readonly unknown[];
  load: () => Promise<{ online: OnlineAccess }>;
  join: () => Promise<{ online: OnlineAccess }>;
}) {
  const query = useQuery({ queryKey, queryFn: load, retry: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const notShared =
    query.error instanceof ApiError && query.error.code === "ONLINE_ACCESS_NOT_AVAILABLE";
  if (query.isLoading || (loadError(query) && !notShared)) return null;

  const online = query.data?.online;

  const open = async () => {
    // Opened inside the click so pop-up blockers allow it; filled in after.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    setBusy(true);
    setError("");
    try {
      const { online: fresh } = await join();
      if (tab) tab.location.href = fresh.joinUrl;
      else window.location.assign(fresh.joinUrl);
    } catch (cause) {
      tab?.close();
      setError(describeError(cause, "We couldn’t open the link. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ev-panel rounded-[var(--ev-r-md)] p-5">
      <p className="ev-rsvp-label ev-muted">Join online</p>
      {!online ? (
        <p className="mt-2 text-sm">
          {describeError(query.error, "The host hasn’t shared the joining link yet.")} Check
          back here before it starts.
        </p>
      ) : (
        <>
          <p className="mt-1 font-display text-lg font-semibold">
            {platformName(online.platform)}
          </p>
          {online.password && (
            <p className="mt-2 text-sm">
              Passcode: <span className="font-mono font-semibold">{online.password}</span>
            </p>
          )}
          {online.instructions && (
            <p className="ev-muted mt-2 whitespace-pre-line text-sm">{online.instructions}</p>
          )}
          <Button className="mt-4" disabled={busy} onClick={() => void open()}>
            {busy ? "Opening…" : "Join now"}
          </Button>
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
